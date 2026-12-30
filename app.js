(() => {
  let state = PartyStorage.load();
  let activeCategory = 'all';
  let searchTerm = '';
  let activeRunner = null;
  let activeGameMeta = null;
  let activePlayers = [];
  let activeSessionId = null;
  let deferredPrompt = null;

  const els = {
    headerCoins: document.getElementById('headerCoins'),
    installPwaBtn: document.getElementById('installPwaBtn'),
    views: document.querySelectorAll('.view'),
    navLinks: document.querySelectorAll('.nav-link[data-nav]'),
    playNowBtn: document.getElementById('playNowBtn'),
    countBtns: document.querySelectorAll('.count-btn'),
    homePlayerInputs: document.getElementById('homePlayerInputs'),
    statGamesPlayed: document.getElementById('statGamesPlayed'),
    statTotalCoins: document.getElementById('statTotalCoins'),
    statBestScore: document.getElementById('statBestScore'),
    featuredGamesGrid: document.getElementById('featuredGamesGrid'),
    recentGamesList: document.getElementById('recentGamesList'),
    allGamesGrid: document.getElementById('allGamesGrid'),
    gameSearchInput: document.getElementById('gameSearchInput'),
    categoryFilters: document.getElementById('categoryFilters'),
    leaderboardBody: document.getElementById('leaderboardBody'),
    resetLeaderboardBtn: document.getElementById('resetLeaderboardBtn'),
    profileNameInput: document.getElementById('profileNameInput'),
    saveProfileNameBtn: document.getElementById('saveProfileNameBtn'),
    profileGamesPlayed: document.getElementById('profileGamesPlayed'),
    profileWins: document.getElementById('profileWins'),
    profileCoins: document.getElementById('profileCoins'),
    profileBestScore: document.getElementById('profileBestScore'),
    profileHistoryList: document.getElementById('profileHistoryList'),
    gameModal: document.getElementById('gameModal'),
    arenaTitle: document.getElementById('arenaTitle'),
    arenaSubtitle: document.getElementById('arenaSubtitle'),
    arenaRestartBtn: document.getElementById('arenaRestartBtn'),
    arenaExitBtn: document.getElementById('arenaExitBtn'),
    arenaPlayerCards: document.getElementById('arenaPlayerCards'),
    arenaTurnBadge: document.getElementById('arenaTurnBadge'),
    arenaScoreBadge: document.getElementById('arenaScoreBadge'),
    arenaTimerBadge: document.getElementById('arenaTimerBadge'),
    arenaStage: document.getElementById('arenaStage'),
    arenaResultPanel: document.getElementById('arenaResultPanel'),
    resultHeading: document.getElementById('resultHeading'),
    resultSummary: document.getElementById('resultSummary'),
    resultRewardBanner: document.getElementById('resultRewardBanner'),
    resultScores: document.getElementById('resultScores'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    backToGamesBtn: document.getElementById('backToGamesBtn'),
    toastContainer: document.getElementById('toastContainer')
  };

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    els.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function navigate(viewName) {
    els.views.forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
    els.navLinks.forEach((btn) => btn.classList.toggle('active', btn.dataset.nav === viewName));
    if (viewName === 'leaderboard') PartyLeaderboard.render(els.leaderboardBody, state);
    if (viewName === 'profile') renderProfile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function createGameCard(game) {
    const card = document.createElement('article');
    card.className = 'game-card';
    card.innerHTML = `
      <div>
        <div class="game-card-top">
          <span class="game-icon">${game.code}</span>
          <span class="game-cat">${game.category}</span>
        </div>
        <h3 style="margin-top:12px;">${PartyMultiplayer.escapeHtml(game.name)}</h3>
        <p>${PartyMultiplayer.escapeHtml(game.desc)}</p>
      </div>
      <div class="game-card-footer">
        <span class="game-meta">${game.players}</span>
        <button type="button" class="btn btn-cream btn-sm">Play</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => launchGame(game.id));
    return card;
  }

  function renderHome() {
    els.headerCoins.textContent = state.coins;
    els.statGamesPlayed.textContent = state.totalGamesPlayed;
    els.statTotalCoins.textContent = state.coins;
    els.statBestScore.textContent = state.bestScore;

    els.countBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.count) === state.playerCount));
    PartyMultiplayer.renderSetupInputs(els.homePlayerInputs, state, (idx, val) => {
      state.players[idx].name = val;
      PartyStorage.save(state);
    });

    els.featuredGamesGrid.innerHTML = '';
    PartyGames.CATALOG.slice(0, 4).forEach((g) => els.featuredGamesGrid.appendChild(createGameCard(g)));

    if (!state.recentGames.length) {
      els.recentGamesList.innerHTML = '<div class="empty-state">No recent games yet. Hit Play Now to start!</div>';
    } else {
      els.recentGamesList.innerHTML = state.recentGames.slice(0, 5).map((item) => `
        <div class="recent-item">
          <div>
            <strong>${PartyMultiplayer.escapeHtml(item.gameName)}</strong>
            <span class="game-meta"> • Winner: ${PartyMultiplayer.escapeHtml(item.winnerName)}</span>
          </div>
          <span class="game-meta">Best: ${item.bestScore} • +${item.coinsEarned} coins</span>
        </div>
      `).join('');
    }
  }

  function renderGamesLibrary() {
    const filtered = PartyGames.CATALOG.filter((g) => {
      const catMatch = activeCategory === 'all' || g.category === activeCategory;
      const q = searchTerm.trim().toLowerCase();
      const textMatch = !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    els.allGamesGrid.innerHTML = '';
    if (!filtered.length) {
      els.allGamesGrid.innerHTML = '<div class="empty-state">No games match your filter.</div>';
      return;
    }
    filtered.forEach((g) => els.allGamesGrid.appendChild(createGameCard(g)));
  }

  function renderProfile() {
    const p1 = state.players[0] || { name: 'Player 1' };
    const pStats = state.profileStats || { gamesPlayed: 0, wins: 0, bestScore: 0 };
    els.profileNameInput.value = p1.name;
    els.profileGamesPlayed.textContent = pStats.gamesPlayed;
    els.profileWins.textContent = pStats.wins;
    els.profileCoins.textContent = state.coins;
    els.profileBestScore.textContent = pStats.bestScore;

    if (!state.recentGames.length) {
      els.profileHistoryList.innerHTML = '<div class="empty-state">No match history yet.</div>';
    } else {
      els.profileHistoryList.innerHTML = state.recentGames.slice(0, 10).map((item) => `
        <div class="recent-item">
          <strong>${PartyMultiplayer.escapeHtml(item.gameName)}</strong>
          <span class="game-meta">${item.bestScore} pts • +${item.coinsEarned} coins</span>
        </div>
      `).join('');
    }
  }

  function launchGame(gameId) {
    const game = PartyGames.CATALOG.find((g) => g.id === gameId);
    if (!game) return;
    if (activeRunner) activeRunner.cleanup();

    activeGameMeta = game;
    activePlayers = PartyMultiplayer.getActivePlayers(state);
    activeSessionId = `${game.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    els.arenaTitle.textContent = game.name;
    els.arenaSubtitle.textContent = `${activePlayers.length}P Local • ${game.desc}`;
    els.arenaResultPanel.classList.add('hidden');
    els.gameModal.classList.remove('hidden');

    PartyMultiplayer.renderArenaCards(els.arenaPlayerCards, activePlayers, activePlayers.map(() => 0), 0);

    activeRunner = PartyGames.createRunner({
      gameId: game.id,
      players: activePlayers,
      stage: els.arenaStage,
      hud: {
        turnEl: els.arenaTurnBadge,
        scoreEl: els.arenaScoreBadge,
        timeEl: els.arenaTimerBadge
      },
      onScoreUpdate: (scores, turn) => {
        PartyMultiplayer.renderArenaCards(els.arenaPlayerCards, activePlayers, scores, turn);
      },
      onFinish: ({ scores, winnerIndex, summary }) => {
        const res = PartyStorage.recordMatchResult({
          sessionId: activeSessionId,
          gameId: game.id,
          gameName: game.name,
          players: activePlayers,
          scores,
          winnerIndex,
          summary
        });
        state = res.state;
        renderHome();
        PartyLeaderboard.render(els.leaderboardBody, state);
        renderProfile();

        els.resultHeading.textContent = winnerIndex >= 0 ? `${activePlayers[winnerIndex].name} Wins!` : 'Round Complete!';
        els.resultSummary.textContent = summary;
        els.resultRewardBanner.textContent = res.duplicate
          ? 'Reward already claimed for this match'
          : `+${res.reward} Coins Awarded`;
        els.resultScores.innerHTML = activePlayers.map((p, i) => `
          <div class="hud-badge">${PartyMultiplayer.escapeHtml(p.name)}: ${scores[i]} pts</div>
        `).join('');
        els.arenaResultPanel.classList.remove('hidden');
        toast(`Earned +${res.reward} coins in ${game.name}!`);
      }
    });
  }

  function closeArena() {
    if (activeRunner) activeRunner.cleanup();
    activeRunner = null;
    els.gameModal.classList.add('hidden');
  }

  // Events
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      navigate(navBtn.dataset.nav);
    }
  });

  els.playNowBtn.addEventListener('click', () => {
    const randomGame = PartyGames.CATALOG[Math.floor(Math.random() * PartyGames.CATALOG.length)];
    launchGame(randomGame.id);
  });

  els.countBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.playerCount = Number(btn.dataset.count);
      PartyStorage.save(state);
      renderHome();
    });
  });

  els.gameSearchInput.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderGamesLibrary();
  });

  els.categoryFilters.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill[data-category]');
    if (!pill) return;
    activeCategory = pill.dataset.category;
    els.categoryFilters.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === pill));
    renderGamesLibrary();
  });

  els.saveProfileNameBtn.addEventListener('click', () => {
    const name = els.profileNameInput.value.trim() || 'Player 1';
    state.players[0].name = name;
    PartyStorage.save(state);
    renderHome();
    renderProfile();
    toast('Player name updated.');
  });

  els.resetLeaderboardBtn.addEventListener('click', () => {
    if (!window.confirm('Reset all leaderboard rankings?')) return;
    state = PartyStorage.resetLeaderboard();
    PartyLeaderboard.render(els.leaderboardBody, state);
    toast('Leaderboard reset.');
  });

  els.arenaRestartBtn.addEventListener('click', () => {
    if (activeGameMeta) launchGame(activeGameMeta.id);
  });
  els.playAgainBtn.addEventListener('click', () => {
    if (activeGameMeta) launchGame(activeGameMeta.id);
  });
  els.arenaExitBtn.addEventListener('click', closeArena);
  els.backToGamesBtn.addEventListener('click', () => {
    closeArena();
    navigate('games');
  });

  // PWA Install
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    els.installPwaBtn.classList.remove('hidden');
  });

  els.installPwaBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    els.installPwaBtn.classList.add('hidden');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Init
  renderHome();
  renderGamesLibrary();
  PartyLeaderboard.render(els.leaderboardBody, state);
  renderProfile();
})();
