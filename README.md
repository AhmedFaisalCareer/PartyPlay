# PartyPlay 2.0

Offline-ready local multiplayer party gaming platform for **1–4 players** with **16 playable mini-games**, `localStorage` persistence, leaderboard rankings, coin rewards, and PWA support.

## Run Locally

```bash
python -m http.server 5500
```

Then open `http://localhost:5500`.

## Folder Structure

- `index.html` — Main SPA shell and Game Arena modal
- `manifest.json` — PWA manifest
- `sw.js` — Offline Service Worker
- `icon.png` — App icon
- `css/style.css` — Design system using `#183D30`, `#244C3C`, `#DCE5D9`, and `#F7F5EF`
- `js/storage.js` — `localStorage` persistence, duplicate-reward guard, and history
- `js/multiplayer.js` — 1–4 player setup, badges, and turn cards
- `js/leaderboard.js` — Rankings and reset confirmation
- `js/games.js` — All 16 playable mini-games
- `js/app.js` — Navigation, search, filters, PWA install, and arena lifecycle
