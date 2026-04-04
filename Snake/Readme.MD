# 🐍 SNAKE.EXE — Terminal Edition

A retro terminal-aesthetic Snake game built with **HTML, CSS, JavaScript** and an optional **PHP** backend for score tracking. Deployable on GitHub Pages (static) or any PHP web host.

---

## 🎮 Features

- Classic Snake gameplay with increasing speed per level
- Retro terminal / CRT aesthetic with scanlines, glow effects, and pixel fonts
- Particle effects on food collection
- Animated snake head with eyes
- Persistent high score via `localStorage`
- Optional PHP score API for server-side leaderboard
- Mobile-friendly with on-screen d-pad controls

---

## 🚀 Deployment

### Option 1 — GitHub Pages (static, recommended)

1. Fork or push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to `main` branch, root (`/`) folder
4. Visit `https://<your-username>.github.io/<repo-name>/`

> GitHub Pages serves `index.html` directly — no PHP needed.

---

### Option 2 — PHP Host (shared hosting, VPS, etc.)

1. Upload all files to your web server's public directory
2. Make sure PHP 7.4+ is installed
3. Visit your domain — `index.php` will serve the game
4. Optional: ensure the directory is **writable** for `scores.json` (score API)

```bash
chmod 755 /path/to/snake-game/
```

---

### Option 3 — Local Development

```bash
# Static (no PHP needed)
npx serve .
# or
python3 -m http.server 8080

# With PHP
php -S localhost:8080
```

Then open `http://localhost:8080` in your browser.

---

## 📁 File Structure

```
snake-game/
├── index.html   # Game markup
├── style.css    # Retro terminal styles
├── game.js      # Game engine (Snake logic, rendering, input)
├── index.php    # PHP entry point + optional score API
├── scores.json  # Auto-created by PHP score API (gitignored)
└── README.md
```

---

## 🕹️ Controls

| Key            | Action       |
|----------------|--------------|
| Arrow Keys / WASD | Move snake |
| `P`            | Pause / Resume |
| `R`            | Restart      |
| On-screen D-pad | Mobile move |

---

## 🔧 Configuration

Edit the top of `game.js` to tweak gameplay:

```js
const COLS = 20, ROWS = 20;   // Grid size
let speed   = 130;             // Starting tick ms (lower = faster)
// Level speed formula: speed = max(50, 130 - (level-1) * 10)
```

---

## 📜 License

MIT — free to use, modify, and deploy.