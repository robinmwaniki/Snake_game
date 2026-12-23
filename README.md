# Snake — Arcade Edition

A dependency-free browser Snake game built with vanilla JavaScript, HTML5 Canvas and CSS. It keeps the retro terminal aesthetic while adding arcade modes, power-ups, progression and mobile controls.

## Features

- **Game modes:** Classic, Survival, 90-second Time Attack, seeded Daily Challenge and CPU Duel.
- **Power-ups:** temporary speed boost, slow motion, shield and food magnet.
- **Progression:** score multipliers, faster levels, Survival/Daily obstacles and achievements.
- **Competition:** local CPU rival in Duel mode and a browser-local top-score list.
- **Personalization:** Matrix, Amber and Ice themes; optional synthesized sound effects.
- **Statistics:** local best score, games played, food collected and achievements.
- **Controls:** arrow keys, WASD, swipe gestures and on-screen directional pad; P pauses, R restarts and M toggles sound.
- **Accessibility:** semantic controls, keyboard focus indicators, canvas description and reduced-motion CSS support.
- **Resilience:** browser storage is optional; the game remains playable if local storage is unavailable.

## Run locally

No build tools, package installation, backend or database are required.

1. Clone the repository:
   ```bash
   git clone https://github.com/robinmwaniki/Snake_game.git
   cd Snake_game
   ```
2. Open `index.html` in a modern browser, or run:
   ```bash
   python -m http.server 8000
   ```
3. Visit http://localhost:8000.

## GitHub Pages

The game is a static site. Publish the repository root (where `index.html` lives) using the repository's GitHub Pages settings. No PHP execution, server, build step or environment variables are required. `index.php` is retained for compatible PHP hosts, but GitHub Pages serves `index.html`.

## Project structure

```text
Snake_game/
├── index.html
├── style.css
├── game.js
├── index.php
└── .github/workflows/
```

## Data and privacy

Scores, settings and achievements are stored only in the current browser using `localStorage`. They are not synchronized between devices and are not a global online leaderboard. If browser storage is blocked or cleared, saved progress may be unavailable; gameplay still works.

## Author

**Robin Mwaniki** · [GitHub](https://github.com/robinmwaniki)
