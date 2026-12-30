const PartyLeaderboard = (() => {
  function getSortedEntries(state) {
    const map = state.leaderboard || {};
    return Object.values(map).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.gamesPlayed - a.gamesPlayed;
    });
  }

  function render(tbody, state) {
    const rows = getSortedEntries(state);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No matches recorded yet. Play a game to claim Rank #1!</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((entry, idx) => {
      const rank = idx + 1;
      const medal = rank === 1 ? '<span class="medal">1st</span>'
        : rank === 2 ? '<span class="medal">2nd</span>'
        : rank === 3 ? '<span class="medal">3rd</span>'
        : `<strong>#${rank}</strong>`;
      return `
        <tr>
          <td>${medal}</td>
          <td><strong>${PartyMultiplayer.escapeHtml(entry.name)}</strong></td>
          <td>${entry.score}</td>
          <td>${entry.wins}</td>
          <td>${entry.gamesPlayed}</td>
        </tr>
      `;
    }).join('');
  }

  return { getSortedEntries, render };
})();
