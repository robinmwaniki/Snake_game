# Snake — Terminal Edition

A browser-based Snake game built with vanilla JavaScript, HTML5 Canvas and CSS. It presents the classic arcade game in a retro terminal-inspired interface.

## Gameplay preview

<p align="center">
  <img src="assets/snake-gameplay-concept.svg" alt="Illustrative retro terminal-style Snake game board; not a captured gameplay screenshot" width="100%" />
</p>

> This is a concept illustration of the game's terminal-inspired visual style, not a screenshot captured from a running session.

## Features

- Canvas-based 20 × 20 game board.
- Keyboard movement using the arrow keys or **W**, **A**, **S** and **D**.
- Pause and resume gameplay with **P**.
- Restart the current game with **R** or the restart button.
- Score increases when the snake eats food; points are multiplied by the current level.
- Automatic level progression, with the game speed increasing as the score grows.
- Wall and self-collision detection.
- High score saved in the browser using `localStorage`.
- Visual effects including glowing food, particle effects, scanlines and game-state overlays.
- Responsive layout with touch controls on supported small-screen layouts.

## Tech Stack

- HTML5
- CSS3
- JavaScript (vanilla)
- HTML5 Canvas
- Browser `localStorage`

## Run Locally

No build tools, package installation or backend server are required.

1. Clone the repository:

   ```bash
   git clone https://github.com/robinmwaniki/Snake_game.git
   cd Snake_game
   ```

2. Open `index.html` in a modern web browser.

   Alternatively, start a simple local server:

   ```bash
   python -m http.server 8000
   ```

   Then visit [http://localhost:8000](http://localhost:8000).

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / W A S D | Move the snake |
| P | Pause or resume |
| R | Restart |

You can also use the on-screen controls when they are displayed on smaller screens.

## Project Structure

```text
Snake_game/
├── index.html   # Game layout, canvas and overlays
├── style.css    # Terminal-inspired styling and responsive layout
├── game.js      # Game loop, movement, scoring, collisions and effects
└── README.md
```

## How Scoring Works

Eating food awards points based on the current level. Every 100 points advances the level, and the snake moves faster up to the configured speed limit. The best score is stored locally in the browser, so it is specific to the browser and device being used.

## Author

**Robin Mwaniki**  
[GitHub](https://github.com/robinmwaniki)

## License

No license file is currently included in this repository. Contact the author before redistributing or reusing the project beyond applicable GitHub terms.
