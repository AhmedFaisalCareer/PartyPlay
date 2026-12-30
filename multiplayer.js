const PartyMultiplayer = (() => {
  const IDENTITIES = [
    { badge: 'P1', label: 'Forest Crest', cls: 'p-1' },
    { badge: 'P2', label: 'Sage Ring', cls: 'p-2' },
    { badge: 'P3', label: 'Moss Star', cls: 'p-3' },
    { badge: 'P4', label: 'Cream Crown', cls: 'p-4' }
  ];

  function getActivePlayers(state) {
    const count = Math.min(4, Math.max(1, Number(state.playerCount) || 2));
    return state.players.slice(0, count).map((p, i) => ({
      ...p,
      name: (p.name || `Player ${i + 1}`).trim() || `Player ${i + 1}`,
      identity: IDENTITIES[i]
    }));
  }

  function renderSetupInputs(container, state, onChange) {
    const count = Math.min(4, Math.max(1, Number(state.playerCount) || 2));
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const p = state.players[i] || { name: `Player ${i + 1}` };
      const box = document.createElement('div');
      box.className = 'player-input-box';

      const badge = document.createElement('span');
      badge.className = `player-badge ${IDENTITIES[i].cls}`;
      badge.textContent = IDENTITIES[i].badge;

      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 18;
      input.value = p.name;
      input.setAttribute('aria-label', `Player ${i + 1} name`);
      input.addEventListener('input', () => {
        onChange(i, input.value);
      });

      box.appendChild(badge);
      box.appendChild(input);
      container.appendChild(box);
    }
  }

  function renderArenaCards(container, players, scores, activeTurn) {
    container.innerHTML = '';
    players.forEach((p, idx) => {
      const card = document.createElement('div');
      card.className = `arena-player-card ${idx === activeTurn ? 'active-turn' : ''}`;
      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="player-badge ${p.identity.cls}">${p.identity.badge}</span>
          <strong>${escapeHtml(p.name)}</strong>
        </div>
        <span>${scores[idx] ?? 0} pts</span>
      `;
      container.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { getActivePlayers, renderSetupInputs, renderArenaCards, escapeHtml };
})();
