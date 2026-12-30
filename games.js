const PartyGames = (() => {
  const CATALOG = [
    { id: 'tictactoe', name: 'Tic Tac Toe', code: 'TT', category: 'party', players: '1-2P', desc: 'Classic 3x3 showdown with win and draw detection.' },
    { id: 'reaction', name: 'Reaction Rush', code: 'RR', category: 'reflex', players: '1-4P', desc: 'Wait for the go cue and tap as fast as possible.' },
    { id: 'taprace', name: 'Tap Race', code: 'TR', category: 'reflex', players: '1-4P', desc: 'Race to 40 taps before your rivals.' },
    { id: 'memory', name: 'Memory Match', code: 'MM', category: 'puzzle', players: '1-4P', desc: 'Flip cards and match pairs across turns.' },
    { id: 'bomb', name: 'Bomb Timer', code: 'BT', category: 'party', players: '1-4P', desc: 'Pass the ticking bomb before it detonates.' },
    { id: 'colorclash', name: 'Color Clash', code: 'CC', category: 'reflex', players: '1-4P', desc: 'Pick the matching color under shifting prompts.' },
    { id: 'simon', name: 'Simon Says', code: 'SS', category: 'puzzle', players: '1-4P', desc: 'Repeat the growing sequence of pads accurately.' },
    { id: 'math', name: 'Math Sprint', code: 'MS', category: 'puzzle', players: '1-4P', desc: 'Solve rapid arithmetic before the clock hits zero.' },
    { id: 'stack', name: 'Stack Tower', code: 'ST', category: 'arcade', players: '1-4P', desc: 'Drop sliding blocks to build the tallest tower.' },
    { id: 'colorswitch', name: 'Color Switch', code: 'CS', category: 'arcade', players: '1-4P', desc: 'Guide the ball through matching color arcs.' },
    { id: 'merge', name: 'Merge Numbers', code: 'MN', category: 'puzzle', players: '1-4P', desc: 'Slide and merge tiles to reach higher numbers.' },
    { id: 'dodge', name: 'Dodge Arena', code: 'DA', category: 'arcade', players: '1-4P', desc: 'Weave through falling hazards and stay alive.' },
    { id: 'golf', name: 'Mini Golf', code: 'MG', category: 'arcade', players: '1-4P', desc: 'Drag to aim and sink the ball in limited strokes.' },
    { id: 'drawguess', name: 'Draw & Guess', code: 'DG', category: 'party', players: '2-4P', desc: 'Sketch the secret prompt, then lock in the guess.' },
    { id: 'crowd', name: 'Crowd Control', code: 'KC', category: 'arcade', players: '1-4P', desc: 'Collect tokens while dodging moving blockers.' },
    { id: 'speedtap', name: 'Speed Tap', code: 'SP', category: 'reflex', players: '1-4P', desc: 'Hit targets rapidly before the timer expires.' }
  ];

  function createRunner({ gameId, players, stage, hud, onScoreUpdate, onFinish }) {
    let timers = [];
    let rafId = null;
    let disposed = false;
    const scores = players.map(() => 0);
    let currentTurn = 0;

    function setTimeoutSafe(fn, ms) {
      const id = setTimeout(() => { if (!disposed) fn(); }, ms);
      timers.push(id);
      return id;
    }

    function setIntervalSafe(fn, ms) {
      const id = setInterval(() => { if (!disposed) fn(); }, ms);
      timers.push(id);
      return id;
    }

    function updateHud(turnIdx, scoreVal, timeText) {
      if (disposed) return;
      currentTurn = turnIdx;
      hud.turnEl.textContent = `Turn: ${players[turnIdx].name}`;
      hud.scoreEl.textContent = `Score: ${scoreVal}`;
      hud.timeEl.textContent = `Time: ${timeText}`;
      onScoreUpdate([...scores], currentTurn);
    }

    function finish(summary) {
      if (disposed) return;
      disposed = true;
      cleanup();
      let winnerIndex = 0;
      for (let i = 1; i < scores.length; i++) {
        if (scores[i] > scores[winnerIndex]) winnerIndex = i;
      }
      if (players.length > 1 && scores.every((s) => s === scores[0])) {
        winnerIndex = -1;
      }
      onFinish({ scores: [...scores], winnerIndex, summary });
    }

    function cleanup() {
      timers.forEach((id) => clearTimeout(id));
      timers.forEach((id) => clearInterval(id));
      timers = [];
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }

    stage.innerHTML = '';

    const handlers = {
      tictactoe() {
        const board = Array(9).fill('');
        const marks = ['X', 'O'];
        let turn = 0;
        updateHud(0, 0, '2P');
        const grid = document.createElement('div');
        grid.className = 'ttt-board';
        const lines = [
          [0,1,2],[3,4,5],[6,7,8],
          [0,3,6],[1,4,7],[2,5,8],
          [0,4,8],[2,4,6]
        ];
        function checkWin() {
          for (const [a,b,c] of lines) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
          }
          return board.every(Boolean) ? 'DRAW' : null;
        }
        for (let i = 0; i < 9; i++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ttt-cell';
          btn.addEventListener('click', () => {
            if (board[i] || disposed) return;
            const mark = marks[turn % 2];
            board[i] = mark;
            btn.textContent = mark;
            const res = checkWin();
            if (res === 'X' || res === 'O') {
              const pIdx = res === 'X' ? 0 : Math.min(1, players.length - 1);
              scores[pIdx] += 100;
              finish(`${players[pIdx].name} won Tic Tac Toe!`);
            } else if (res === 'DRAW') {
              scores.forEach((_, idx) => { scores[idx] += 30; });
              finish('Match ended in a draw!');
            } else {
              turn += 1;
              const nextIdx = players.length > 1 ? turn % players.length : 0;
              updateHud(nextIdx, scores[nextIdx], '2P');
            }
          });
          grid.appendChild(btn);
        }
        stage.appendChild(grid);
      },

      reaction() {
        let round = 0;
        const maxRounds = players.length * 2;
        let waiting = true;
        let goTime = 0;
        updateHud(0, 0, 'Wait...');
        const pad = document.createElement('button');
        pad.type = 'button';
        pad.className = 'btn btn-sage';
        pad.style.cssText = 'width:min(420px,90%);height:200px;font-size:1.4rem;';
        pad.textContent = 'Wait for GO...';

        function scheduleGo() {
          waiting = true;
          pad.style.background = '#244C3C';
          pad.textContent = 'WAIT...';
          const delay = 1000 + Math.random() * 1800;
          setTimeoutSafe(() => {
            waiting = false;
            goTime = performance.now();
            pad.style.background = '#F7F5EF';
            pad.style.color = '#183D30';
            pad.textContent = 'TAP NOW!';
          }, delay);
        }

        pad.addEventListener('click', () => {
          const pIdx = round % players.length;
          if (waiting) {
            scores[pIdx] = Math.max(0, scores[pIdx] - 20);
            pad.textContent = 'Too early! -20';
          } else {
            const ms = Math.round(performance.now() - goTime);
            const pts = Math.max(20, 400 - Math.floor(ms / 2));
            scores[pIdx] += pts;
            pad.style.background = '#244C3C';
            pad.style.color = '#F7F5EF';
            pad.textContent = `${ms} ms (+${pts})`;
          }
          round += 1;
          if (round >= maxRounds) {
            finish('Reaction Rush complete!');
          } else {
            const nextIdx = round % players.length;
            updateHud(nextIdx, scores[nextIdx], `R${round + 1}/${maxRounds}`);
            setTimeoutSafe(scheduleGo, 650);
          }
        });
        stage.appendChild(pad);
        scheduleGo();
      },

      taprace() {
        const target = 40;
        let timeLeft = 20;
        let turn = 0;
        updateHud(0, 0, `${timeLeft}s`);
        const info = document.createElement('p');
        info.textContent = `First to ${target} taps! Active: ${players[0].name}`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-cream';
        btn.style.cssText = 'width:220px;height:120px;font-size:1.3rem;';
        btn.textContent = 'TAP!';
        btn.addEventListener('click', () => {
          const idx = turn % players.length;
          scores[idx] += 1;
          info.textContent = `${players[idx].name}: ${scores[idx]} / ${target}`;
          if (scores[idx] >= target) {
            finish(`${players[idx].name} hit ${target} taps first!`);
            return;
          }
          if (players.length > 1 && scores[idx] % 5 === 0) {
            turn = (turn + 1) % players.length;
          }
          updateHud(turn, scores[turn], `${timeLeft}s`);
        });
        stage.append(info, btn);
        setIntervalSafe(() => {
          timeLeft -= 1;
          updateHud(turn, scores[turn], `${timeLeft}s`);
          if (timeLeft <= 0) finish('Time is up in Tap Race!');
        }, 1000);
      },

      memory() {
        const icons = ['A','B','C','D','E','F','G','H'];
        const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
        let first = null;
        let lock = false;
        let matchedCount = 0;
        let turn = 0;
        updateHud(0, 0, 'Pairs');
        const grid = document.createElement('div');
        grid.className = 'memory-grid';

        deck.forEach((sym) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'mem-card';
          card.textContent = '?';
          card.addEventListener('click', () => {
            if (lock || card.classList.contains('matched') || card === first) return;
            card.textContent = sym;
            card.classList.add('revealed');
            if (!first) {
              first = card;
              return;
            }
            lock = true;
            if (first.textContent === sym) {
              first.classList.add('matched');
              card.classList.add('matched');
              scores[turn] += 50;
              matchedCount += 2;
              first = null;
              lock = false;
              updateHud(turn, scores[turn], `${matchedCount / 2}/8`);
              if (matchedCount === deck.length) finish('All pairs matched!');
            } else {
              setTimeoutSafe(() => {
                first.textContent = '?';
                card.textContent = '?';
                first.classList.remove('revealed');
                card.classList.remove('revealed');
                first = null;
                lock = false;
                turn = (turn + 1) % players.length;
                updateHud(turn, scores[turn], `${matchedCount / 2}/8`);
              }, 550);
            }
          });
          grid.appendChild(card);
        });
        stage.appendChild(grid);
      },

      bomb() {
        let holder = 0;
        let remaining = 18 + Math.floor(Math.random() * 10);
        let passes = 0;
        updateHud(0, 0, `${remaining}s`);
        const label = document.createElement('h3');
        label.textContent = `Bomb with ${players[holder].name}!`;
        const passBtn = document.createElement('button');
        passBtn.type = 'button';
        passBtn.className = 'btn btn-cream';
        passBtn.textContent = 'PASS BOMB';
        passBtn.addEventListener('click', () => {
          scores[holder] += 15;
          holder = (holder + 1) % players.length;
          passes += 1;
          label.textContent = `Bomb with ${players[holder].name}! (Passes: ${passes})`;
          updateHud(holder, scores[holder], `${remaining}s`);
        });
        stage.append(label, passBtn);
        setIntervalSafe(() => {
          remaining -= 1;
          updateHud(holder, scores[holder], `${Math.max(0, remaining)}s`);
          if (remaining <= 0) {
            scores[holder] = Math.max(0, scores[holder] - 30);
            finish(`Boom! ${players[holder].name} held the bomb at zero.`);
          }
        }, 1000);
      },

      colorclash() {
        const colors = [
          { name: 'FOREST', hex: '#183D30', fg: '#F7F5EF' },
          { name: 'CREAM', hex: '#F7F5EF', fg: '#183D30' },
          { name: 'SAGE', hex: '#DCE5D9', fg: '#183D30' },
          { name: 'PINE', hex: '#244C3C', fg: '#F7F5EF' }
        ];
        let rounds = 0;
        const maxRounds = 12;
        let target = colors[0];
        let turn = 0;
        const prompt = document.createElement('h3');
        const choices = document.createElement('div');
        choices.className = 'color-choices';

        function nextRound() {
          target = colors[Math.floor(Math.random() * colors.length)];
          const ink = colors[Math.floor(Math.random() * colors.length)];
          prompt.innerHTML = `Tap <span style="text-decoration:underline;">${target.name}</span> (ink: ${ink.name})`;
          choices.innerHTML = '';
          colors.forEach((c) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'color-choice-btn';
            btn.style.background = c.hex;
            btn.style.color = c.fg;
            btn.textContent = c.name;
            btn.addEventListener('click', () => {
              if (c.name === target.name) scores[turn] += 25;
              rounds += 1;
              if (rounds >= maxRounds) {
                finish('Color Clash complete!');
              } else {
                turn = (turn + 1) % players.length;
                updateHud(turn, scores[turn], `${maxRounds - rounds} left`);
                nextRound();
              }
            });
            choices.appendChild(btn);
          });
        }
        updateHud(0, 0, `${maxRounds} left`);
        stage.append(prompt, choices);
        nextRound();
      },

      simon() {
        const pads = ['North', 'East', 'South', 'West'];
        let seq = [];
        let inputIdx = 0;
        let playingSeq = true;
        let turn = 0;
        const status = document.createElement('p');
        const grid = document.createElement('div');
        grid.className = 'simon-grid';
        const buttons = pads.map((name, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'simon-pad';
          btn.style.background = i % 2 === 0 ? '#183D30' : '#244C3C';
          btn.style.color = '#F7F5EF';
          btn.textContent = name;
          btn.addEventListener('click', () => {
            if (playingSeq || disposed) return;
            if (i === seq[inputIdx]) {
              inputIdx += 1;
              scores[turn] += 15;
              updateHud(turn, scores[turn], `Lvl ${seq.length}`);
              if (inputIdx === seq.length) {
                turn = (turn + 1) % players.length;
                setTimeoutSafe(addStep, 600);
              }
            } else {
              finish(`Mistake by ${players[turn].name} at level ${seq.length}!`);
            }
          });
          grid.appendChild(btn);
          return btn;
        });

        function addStep() {
          seq.push(Math.floor(Math.random() * 4));
          inputIdx = 0;
          playingSeq = true;
          status.textContent = 'Watch the sequence...';
          seq.forEach((padIdx, step) => {
            setTimeoutSafe(() => {
              buttons[padIdx].style.background = '#F7F5EF';
              buttons[padIdx].style.color = '#183D30';
              setTimeoutSafe(() => {
                buttons[padIdx].style.background = padIdx % 2 === 0 ? '#183D30' : '#244C3C';
                buttons[padIdx].style.color = '#F7F5EF';
                if (step === seq.length - 1) {
                  playingSeq = false;
                  status.textContent = `${players[turn].name}: repeat!`;
                }
              }, 280);
            }, step * 520);
          });
        }

        updateHud(0, 0, 'Lvl 1');
        stage.append(status, grid);
        addStep();
      },

      math() {
        let timeLeft = 30;
        let turn = 0;
        let answer = 0;
        const qEl = document.createElement('h3');
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'input';
        input.style.maxWidth = '200px';
        input.placeholder = 'Answer';
        const submit = document.createElement('button');
        submit.type = 'button';
        submit.className = 'btn btn-cream';
        submit.textContent = 'Submit';

        function genQ() {
          const a = 2 + Math.floor(Math.random() * 18);
          const b = 2 + Math.floor(Math.random() * 15);
          const mul = Math.random() > 0.65;
          answer = mul ? a * b : a + b;
          qEl.textContent = `${a} ${mul ? '×' : '+'} ${b} = ?`;
          input.value = '';
          input.focus();
        }

        submit.addEventListener('click', () => {
          if (Number(input.value) === answer) {
            scores[turn] += 25;
            turn = (turn + 1) % players.length;
          }
          updateHud(turn, scores[turn], `${timeLeft}s`);
          genQ();
        });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit.click(); });
        updateHud(0, 0, `${timeLeft}s`);
        stage.append(qEl, input, submit);
        genQ();
        setIntervalSafe(() => {
          timeLeft -= 1;
          updateHud(turn, scores[turn], `${timeLeft}s`);
          if (timeLeft <= 0) finish('Math Sprint finished!');
        }, 1000);
      },

      stack() {
        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 340;
        const ctx = canvas.getContext('2d');
        const blocks = [{ x: 110, y: 300, w: 200 }];
        let dir = 1;
        let speed = 3.2;
        let active = { x: 40, y: 276, w: 200 };
        let turn = 0;

        function loop() {
          if (disposed) return;
          active.x += dir * speed;
          if (active.x <= 10 || active.x + active.w >= canvas.width - 10) dir *= -1;
          ctx.fillStyle = '#183D30';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          blocks.forEach((b, i) => {
            ctx.fillStyle = i % 2 === 0 ? '#DCE5D9' : '#F7F5EF';
            ctx.fillRect(b.x, b.y, b.w, 22);
          });
          ctx.fillStyle = '#F7F5EF';
          ctx.fillRect(active.x, active.y, active.w, 22);
          rafId = requestAnimationFrame(loop);
        }

        function drop() {
          const prev = blocks[blocks.length - 1];
          const overlap = Math.min(active.x + active.w, prev.x + prev.w) - Math.max(active.x, prev.x);
          if (overlap <= 8) {
            finish(`Tower complete! Height: ${blocks.length} blocks.`);
            return;
          }
          const x = Math.max(active.x, prev.x);
          const y = prev.y - 24;
          blocks.push({ x, y, w: overlap });
          scores[turn] += 20;
          turn = (turn + 1) % players.length;
          updateHud(turn, scores[turn], `H:${blocks.length}`);
          speed = Math.min(7.5, speed + 0.2);
          active = { x: 20, y: y - 24, w: overlap };
          if (y < 50) finish(`Max tower reached! ${blocks.length} blocks.`);
        }

        const dropBtn = document.createElement('button');
        dropBtn.type = 'button';
        dropBtn.className = 'btn btn-cream';
        dropBtn.textContent = 'Drop Block';
        dropBtn.addEventListener('click', drop);
        canvas.addEventListener('pointerdown', drop);
        stage.append(canvas, dropBtn);
        updateHud(0, 0, 'H:1');
        loop();
      },

      colorswitch() {
        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        const palette = ['#F7F5EF', '#DCE5D9', '#244C3C', '#9BB5A2'];
        let angle = 0;
        let ballColor = 0;
        let ballY = 250;
        let vy = 0;
        let turn = 0;

        function loop() {
          if (disposed) return;
          angle += 0.03;
          vy += 0.28;
          ballY += vy;
          if (ballY > 270) { ballY = 270; vy = -6.5; }
          if (ballY < 50) { ballY = 50; vy = 2; }
          ctx.fillStyle = '#183D30';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const cx = canvas.width / 2;
          const cy = 155;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(cx, cy, 85, angle + i * Math.PI / 2, angle + (i + 1) * Math.PI / 2);
            ctx.strokeStyle = palette[i];
            ctx.lineWidth = 18;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(cx, ballY, 13, 0, Math.PI * 2);
          ctx.fillStyle = palette[ballColor];
          ctx.fill();

          if (Math.abs(ballY - (cy + 85)) < 14) {
            const seg = Math.floor(((Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 2));
            if (seg === ballColor) {
              scores[turn] += 10;
              ballColor = (ballColor + 1) % palette.length;
              turn = (turn + 1) % players.length;
              vy = -7.5;
              updateHud(turn, scores[turn], 'Active');
            }
          }
          rafId = requestAnimationFrame(loop);
        }

        const hopBtn = document.createElement('button');
        hopBtn.type = 'button';
        hopBtn.className = 'btn btn-cream';
        hopBtn.textContent = 'Hop Ball';
        const hop = () => { vy = -7.8; };
        hopBtn.addEventListener('click', hop);
        canvas.addEventListener('pointerdown', hop);
        setTimeoutSafe(() => finish('Color Switch run complete!'), 25000);
        stage.append(canvas, hopBtn);
        updateHud(0, 0, '25s');
        loop();
      },

      merge() {
        let grid = Array.from({ length: 4 }, () => Array(4).fill(0));
        let turn = 0;
        const boardEl = document.createElement('div');
        boardEl.className = 'merge-grid';

        function spawn() {
          const empty = [];
          for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
          if (empty.length) {
            const [r, c] = empty[Math.floor(Math.random() * empty.length)];
            grid[r][c] = Math.random() < 0.85 ? 2 : 4;
          }
        }

        function renderBoard() {
          boardEl.innerHTML = '';
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              const tile = document.createElement('div');
              tile.className = 'merge-tile';
              const v = grid[r][c];
              tile.textContent = v || '';
              if (v >= 64) { tile.style.background = '#F7F5EF'; tile.style.color = '#183D30'; }
              boardEl.appendChild(tile);
            }
          }
        }

        function slideRow(row) {
          const arr = row.filter(Boolean);
          for (let i = 0; i < arr.length - 1; i++) {
            if (arr[i] === arr[i + 1]) {
              arr[i] *= 2;
              scores[turn] += arr[i];
              arr[i + 1] = 0;
            }
          }
          const out = arr.filter(Boolean);
          while (out.length < 4) out.push(0);
          return out;
        }

        function move(dir) {
          const before = JSON.stringify(grid);
          if (dir === 'left') grid = grid.map(slideRow);
          if (dir === 'right') grid = grid.map((r) => slideRow([...r].reverse()).reverse());
          if (dir === 'up' || dir === 'down') {
            for (let c = 0; c < 4; c++) {
              let col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
              if (dir === 'down') col.reverse();
              col = slideRow(col);
              if (dir === 'down') col.reverse();
              for (let r = 0; r < 4; r++) grid[r][c] = col[r];
            }
          }
          if (JSON.stringify(grid) !== before) {
            spawn();
            turn = (turn + 1) % players.length;
            updateHud(turn, scores[turn], 'Move');
            renderBoard();
          }
        }

        const ctrl = document.createElement('div');
        ctrl.style.display = 'flex';
        ctrl.style.gap = '8px';
        ['up','down','left','right'].forEach((d) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn btn-cream btn-sm';
          b.textContent = d.toUpperCase();
          b.addEventListener('click', () => move(d));
          ctrl.appendChild(b);
        });
        spawn(); spawn(); renderBoard();
        updateHud(0, 0, 'Move');
        stage.append(boardEl, ctrl);
        setTimeoutSafe(() => finish('Merge Numbers round complete!'), 35000);
      },

      dodge() {
        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        let px = 210;
        const hazards = [];
        let timeLeft = 22;
        let activeP = 0;

        function loop() {
          if (disposed) return;
          if (Math.random() < 0.08) {
            hazards.push({ x: 20 + Math.random() * 380, y: -12, r: 12, vy: 2.8 + Math.random() * 2.5 });
          }
          ctx.fillStyle = '#183D30';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.fillStyle = '#F7F5EF';
          ctx.fillRect(px - 18, 280, 36, 18);

          for (let i = hazards.length - 1; i >= 0; i--) {
            const h = hazards[i];
            h.y += h.vy;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
            ctx.fillStyle = '#DCE5D9';
            ctx.fill();
            if (Math.hypot(h.x - px, h.y - 289) < h.r + 14) {
              finish(`Hit by obstacle! ${players[activeP].name} lasted ${22 - timeLeft}s.`);
              return;
            }
            if (h.y > canvas.height + 20) {
              hazards.splice(i, 1);
              scores[activeP] += 10;
              updateHud(activeP, scores[activeP], `${timeLeft}s`);
            }
          }
          rafId = requestAnimationFrame(loop);
        }

        canvas.addEventListener('pointermove', (e) => {
          const rect = canvas.getBoundingClientRect();
          px = Math.max(24, Math.min(canvas.width - 24, e.clientX - rect.left));
        });
        setIntervalSafe(() => {
          timeLeft -= 1;
          activeP = (activeP + 1) % players.length;
          updateHud(activeP, scores[activeP], `${timeLeft}s`);
          if (timeLeft <= 0) finish('Survived Dodge Arena!');
        }, 1000);
        stage.appendChild(canvas);
        updateHud(0, 0, `${timeLeft}s`);
        loop();
      },

      golf() {
        const canvas = document.createElement('canvas');
        canvas.width = 440;
        canvas.height = 300;
        const ctx = canvas.getContext('2d');
        const ball = { x: 80, y: 150, vx: 0, vy: 0 };
        const hole = { x: 375, y: 150, r: 16 };
        let strokes = 0;
        let turn = 0;
        let dragging = false;
        let aim = { x: 80, y: 150 };

        function draw() {
          if (disposed) return;
          ball.x += ball.vx;
          ball.y += ball.vy;
          ball.vx *= 0.96;
          ball.vy *= 0.96;
          if (ball.x < 14 || ball.x > canvas.width - 14) ball.vx *= -0.8;
          if (ball.y < 14 || ball.y > canvas.height - 14) ball.vy *= -0.8;

          ctx.fillStyle = '#244C3C';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.beginPath();
          ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
          ctx.fillStyle = '#183D30';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#F7F5EF';
          ctx.fill();

          if (dragging) {
            ctx.beginPath();
            ctx.moveTo(ball.x, ball.y);
            ctx.lineTo(aim.x, aim.y);
            ctx.strokeStyle = '#DCE5D9';
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          if (Math.hypot(ball.x - hole.x, ball.y - hole.y) < 16) {
            scores[turn] += Math.max(40, 140 - strokes * 15);
            finish(`Hole in ${strokes} strokes by ${players[turn].name}!`);
            return;
          }
          rafId = requestAnimationFrame(draw);
        }

        canvas.addEventListener('pointerdown', (e) => {
          dragging = true;
          const r = canvas.getBoundingClientRect();
          aim = { x: e.clientX - r.left, y: e.clientY - r.top };
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const r = canvas.getBoundingClientRect();
          aim = { x: e.clientX - r.left, y: e.clientY - r.top };
        });
        window.addEventListener('pointerup', () => {
          if (!dragging) return;
          dragging = false;
          ball.vx = (ball.x - aim.x) * 0.14;
          ball.vy = (ball.y - aim.y) * 0.14;
          strokes += 1;
          turn = (turn + 1) % players.length;
          updateHud(turn, scores[turn], `Strokes:${strokes}`);
        });

        stage.appendChild(canvas);
        updateHud(0, 0, 'Strokes:0');
        draw();
      },

      drawguess() {
        const words = ['TREE', 'CROWN', 'CASTLE', 'ANCHOR', 'SUN', 'CUP'];
        const word = words[Math.floor(Math.random() * words.length)];
        const drawerIdx = 0;
        const guesserIdx = players.length > 1 ? 1 : 0;

        const prompt = document.createElement('p');
        prompt.innerHTML = `<strong>${players[drawerIdx].name}</strong> draws: <strong>${word}</strong>`;
        const canvas = document.createElement('canvas');
        canvas.width = 440;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#F7F5EF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#183D30';
        ctx.lineWidth = 4;
        let drawing = false;

        canvas.addEventListener('pointerdown', (e) => {
          drawing = true;
          const r = canvas.getBoundingClientRect();
          ctx.beginPath();
          ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!drawing) return;
          const r = canvas.getBoundingClientRect();
          ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
          ctx.stroke();
        });
        window.addEventListener('pointerup', () => { drawing = false; });

        const guessInput = document.createElement('input');
        guessInput.className = 'input';
        guessInput.style.maxWidth = '240px';
        guessInput.placeholder = `${players[guesserIdx].name}'s guess...`;
        const submit = document.createElement('button');
        submit.type = 'button';
        submit.className = 'btn btn-cream';
        submit.textContent = 'Lock Guess';
        submit.addEventListener('click', () => {
          const correct = guessInput.value.trim().toUpperCase() === word;
          scores[drawerIdx] += 40;
          if (correct) scores[guesserIdx] += 80;
          finish(correct ? `Correct! The word was ${word}.` : `Time's up! Word was ${word}.`);
        });

        stage.append(prompt, canvas, guessInput, submit);
        updateHud(drawerIdx, 0, 'Live');
      },

      crowd() {
        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 300;
        const ctx = canvas.getContext('2d');
        const player = { x: 210, y: 150 };
        const coin = { x: 90, y: 90 };
        const blocker = { x: 300, y: 60, vy: 2.8 };
        let timeLeft = 20;
        let turn = 0;

        function loop() {
          if (disposed) return;
          blocker.y += blocker.vy;
          if (blocker.y < 20 || blocker.y > canvas.height - 20) blocker.vy *= -1;

          ctx.fillStyle = '#183D30';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.beginPath();
          ctx.arc(coin.x, coin.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = '#DCE5D9';
          ctx.fill();

          ctx.fillRect(blocker.x - 16, blocker.y - 16, 32, 32);
          ctx.beginPath();
          ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
          ctx.fillStyle = '#F7F5EF';
          ctx.fill();

          if (Math.hypot(player.x - coin.x, player.y - coin.y) < 26) {
            scores[turn] += 30;
            coin.x = 40 + Math.random() * 340;
            coin.y = 40 + Math.random() * 220;
            turn = (turn + 1) % players.length;
            updateHud(turn, scores[turn], `${timeLeft}s`);
          }
          if (Math.hypot(player.x - blocker.x, player.y - blocker.y) < 28) {
            scores[turn] = Math.max(0, scores[turn] - 20);
            player.x = 210;
            player.y = 150;
          }
          rafId = requestAnimationFrame(loop);
        }

        canvas.addEventListener('pointermove', (e) => {
          const r = canvas.getBoundingClientRect();
          player.x = Math.max(16, Math.min(canvas.width - 16, e.clientX - r.left));
          player.y = Math.max(16, Math.min(canvas.height - 16, e.clientY - r.top));
        });
        setIntervalSafe(() => {
          timeLeft -= 1;
          updateHud(turn, scores[turn], `${timeLeft}s`);
          if (timeLeft <= 0) finish('Crowd Control round complete!');
        }, 1000);
        stage.appendChild(canvas);
        updateHud(0, 0, `${timeLeft}s`);
        loop();
      },

      speedtap() {
        let timeLeft = 18;
        let turn = 0;
        const field = document.createElement('div');
        field.style.cssText = 'position:relative;width:100%;max-width:440px;height:260px;background:#183D30;border-radius:12px;overflow:hidden;';
        const target = document.createElement('button');
        target.type = 'button';
        target.className = 'btn btn-cream btn-sm';
        target.style.position = 'absolute';
        target.textContent = 'TAP';

        function placeTarget() {
          const x = 16 + Math.random() * 320;
          const y = 16 + Math.random() * 190;
          target.style.left = `${x}px`;
          target.style.top = `${y}px`;
        }

        target.addEventListener('click', () => {
          scores[turn] += 20;
          turn = (turn + 1) % players.length;
          updateHud(turn, scores[turn], `${timeLeft}s`);
          placeTarget();
        });
        field.appendChild(target);
        stage.appendChild(field);
        placeTarget();
        updateHud(0, 0, `${timeLeft}s`);
        setIntervalSafe(() => {
          timeLeft -= 1;
          updateHud(turn, scores[turn], `${timeLeft}s`);
          if (timeLeft <= 0) finish('Speed Tap time is up!');
        }, 1000);
      }
    };

    (handlers[gameId] || handlers.speedtap)();
    return { cleanup };
  }

  return { CATALOG, createRunner };
})();
