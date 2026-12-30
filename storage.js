const PartyStorage = (() => {
  const STORAGE_KEY = 'partyplay_2_0_state_v1';

  const defaultState = () => ({
    playerCount: 2,
    players: [
      { id: 1, name: 'Player 1', score: 0, wins: 0, gamesPlayed: 0 },
      { id: 2, name: 'Player 2', score: 0, wins: 0, gamesPlayed: 0 },
      { id: 3, name: 'Player 3', score: 0, wins: 0, gamesPlayed: 0 },
      { id: 4, name: 'Player 4', score: 0, wins: 0, gamesPlayed: 0 }
    ],
    coins: 100,
    totalGamesPlayed: 0,
    totalWins: 0,
    bestScore: 0,
    recentGames: [],
    leaderboard: {},
    awardedSessions: {}
  });

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = defaultState();
        save(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch (_) {
      return defaultState();
    }
  }

  function save(state) {
    state.coins = Math.max(0, Math.floor(Number(state.coins) || 0));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function recordMatchResult({ sessionId, gameId, gameName, players, scores, winnerIndex, summary }) {
    const state = load();
    if (sessionId && state.awardedSessions[sessionId]) {
      return { state, reward: state.awardedSessions[sessionId], duplicate: true };
    }

    const activeScores = players.map((_, idx) => Math.max(0, Math.floor(Number(scores[idx]) || 0)));
    const maxScore = Math.max(0, ...activeScores);
    const completionCoins = 15;
    const winCoins = winnerIndex >= 0 ? 25 : 0;
    const totalReward = completionCoins + winCoins;

    state.totalGamesPlayed += 1;
    state.coins = Math.max(0, state.coins + totalReward);
    if (maxScore > state.bestScore) {
      state.bestScore = maxScore;
    }

    players.forEach((p, idx) => {
      const name = (p.name || `Player ${idx + 1}`).trim() || `Player ${idx + 1}`;
      const sc = activeScores[idx];
      const isWin = idx === winnerIndex;

      if (!state.leaderboard[name]) {
        state.leaderboard[name] = { name, score: 0, wins: 0, gamesPlayed: 0 };
      }
      state.leaderboard[name].score += sc;
      state.leaderboard[name].gamesPlayed += 1;
      if (isWin) state.leaderboard[name].wins += 1;

      if (idx === 0) {
        state.profileStats = state.profileStats || { gamesPlayed: 0, wins: 0, bestScore: 0 };
        state.profileStats.gamesPlayed += 1;
        state.profileStats.bestScore = Math.max(state.profileStats.bestScore, sc);
        if (isWin) {
          state.profileStats.wins += 1;
          state.totalWins += 1;
        }
      }
    });

    const entry = {
      id: sessionId || String(Date.now()),
      gameId,
      gameName,
      winnerName: winnerIndex >= 0 && players[winnerIndex] ? players[winnerIndex].name : 'Draw / Solo',
      bestScore: maxScore,
      coinsEarned: totalReward,
      summary: summary || '',
      timestamp: new Date().toISOString()
    };

    state.recentGames = [entry, ...state.recentGames].slice(0, 20);
    if (sessionId) {
      state.awardedSessions[sessionId] = totalReward;
    }

    save(state);
    return { state, reward: totalReward, duplicate: false };
  }

  function resetLeaderboard() {
    const state = load();
    state.leaderboard = {};
    save(state);
    return state;
  }

  return { load, save, recordMatchResult, resetLeaderboard };
})();
