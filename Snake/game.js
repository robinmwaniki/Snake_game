// === SNAKE GAME ENGINE ===
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const COLS = 20, ROWS = 20;
const CELL = canvas.width / COLS;

// DOM refs
const scoreEl      = document.getElementById('score');
const highScoreEl  = document.getElementById('highscore');
const levelEl      = document.getElementById('level');
const overlay      = document.getElementById('overlay');
const gameOverlay  = document.getElementById('gameOverlay');
const finalScoreEl = document.getElementById('finalScore');
const newHighMsg   = document.getElementById('newHighMsg');
const resultTitle  = document.getElementById('resultTitle');
const statusMsg    = document.getElementById('statusMsg');
const pauseInd     = document.getElementById('pauseIndicator');
const startBtn     = document.getElementById('startBtn');
const restartBtn   = document.getElementById('restartBtn');

// Game state
let snake, dir, nextDir, food, score, highScore, level, speed;
let gameLoop, running, paused, started;

// Particle system
let particles = [];

// Load high score
highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
highScoreEl.textContent = pad(highScore);

// === INIT ===
function initGame() {
  snake   = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score   = 0;
  level   = 1;
  speed   = 130;
  particles = [];
  running = true;
  paused  = false;

  placeFood();
  updateHUD();
  setStatus('> RUNNING SNAKE.EXE...');
  clearInterval(gameLoop);
  gameLoop = setInterval(tick, speed);
}

// === PLACE FOOD ===
function placeFood() {
  let pos;
  do {
    pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// === MAIN TICK ===
function tick() {
  if (!running || paused) return;

  // Apply buffered direction
  dir = nextDir;

  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    return endGame();
  }

  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    return endGame();
  }

  snake.unshift(head);

  // Food eaten
  if (head.x === food.x && head.y === food.y) {
    score += level * 10;
    spawnParticles(food.x, food.y);
    updateLevel();
    placeFood();
    updateHUD();
  } else {
    snake.pop();
  }

  draw();
}

// === LEVEL UP ===
function updateLevel() {
  const newLevel = Math.floor(score / 100) + 1;
  if (newLevel !== level) {
    level = newLevel;
    speed = Math.max(50, 130 - (level - 1) * 10);
    clearInterval(gameLoop);
    gameLoop = setInterval(tick, speed);
    setStatus(`> LEVEL UP! VELOCITY INCREASED — LVL ${pad2(level)}`);
    setTimeout(() => setStatus('> RUNNING SNAKE.EXE...'), 1500);
  }
}

// === DRAW ===
function draw() {
  // Background
  ctx.fillStyle = '#020d04';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  drawSnake();
  drawParticles();
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(0,255,65,0.05)';
  ctx.lineWidth = 0.5;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(canvas.width, y * CELL);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((seg, i) => {
    const t = i / snake.length;
    const alpha = 1 - t * 0.6;

    if (i === 0) {
      // Head — bright with glow
      ctx.shadowColor = '#00ff41';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#00ff41';
    } else {
      ctx.shadowBlur = 0;
      const g = Math.floor(200 - t * 160);
      ctx.fillStyle = `rgba(0,${g + 55},${Math.floor(g * 0.25)},${alpha})`;
    }

    const pad = i === 0 ? 1 : 2;
    ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2);

    // Head eyes
    if (i === 0) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#020d04';
      drawEyes(seg);
    }
  });
  ctx.shadowBlur = 0;
}

function drawEyes(head) {
  const eyeSize = 3;
  const offsets = getEyeOffsets();
  offsets.forEach(([ox, oy]) => {
    ctx.fillRect(
      head.x * CELL + ox - eyeSize / 2,
      head.y * CELL + oy - eyeSize / 2,
      eyeSize, eyeSize
    );
  });
}

function getEyeOffsets() {
  const c = CELL, m = c / 2;
  if (dir.x === 1)  return [[m + 5, m - 4], [m + 5, m + 4]];
  if (dir.x === -1) return [[m - 5, m - 4], [m - 5, m + 4]];
  if (dir.y === -1) return [[m - 4, m - 5], [m + 4, m - 5]];
  return                    [[m - 4, m + 5], [m + 4, m + 5]];
}

function drawFood() {
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 200);
  const glow = 8 + pulse * 8;

  ctx.save();
  ctx.shadowColor = '#ff3131';
  ctx.shadowBlur = glow;
  ctx.fillStyle = '#ff3131';

  const cx = food.x * CELL + CELL / 2;
  const cy = food.y * CELL + CELL / 2;
  const r  = CELL / 2 - 3;

  // Diamond shape
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();

  // Inner highlight
  ctx.fillStyle = 'rgba(255,180,180,0.6)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.5);
  ctx.lineTo(cx + r * 0.5, cy);
  ctx.lineTo(cx, cy + r * 0.5);
  ctx.lineTo(cx - r * 0.5, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// === PARTICLES ===
function spawnParticles(gx, gy) {
  const cx = gx * CELL + CELL / 2;
  const cy = gy * CELL + CELL / 2;
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
    const speed = 1.5 + Math.random() * 2.5;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.05 + Math.random() * 0.03,
      color: Math.random() > 0.5 ? '#00ff41' : '#ffb700'
    });
  }
}

function drawParticles() {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    p.vx *= 0.92;
    p.vy *= 0.92;

    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 6;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    ctx.restore();
  });
}

// === END GAME ===
function endGame() {
  running = false;
  clearInterval(gameLoop);

  const isNew = score > highScore;
  if (isNew) {
    highScore = score;
    localStorage.setItem('snakeHighScore', highScore);
    highScoreEl.textContent = pad(highScore);
  }

  finalScoreEl.textContent = pad(score);
  resultTitle.textContent  = 'PROCESS TERMINATED';
  resultTitle.style.color  = 'var(--red)';
  newHighMsg.classList.toggle('hidden', !isNew);
  gameOverlay.classList.add('active');
  setStatus('> PROCESS EXITED WITH CODE 0');
  pauseInd.classList.add('hidden');
}

// === HUD ===
function updateHUD() {
  scoreEl.textContent     = pad(score);
  highScoreEl.textContent = pad(highScore);
  levelEl.textContent     = pad2(level);
}

function setStatus(msg) {
  statusMsg.textContent = msg;
}

function pad(n)  { return String(n).padStart(6, '0'); }
function pad2(n) { return String(n).padStart(2, '0'); }

// === INPUT ===
const DIRS = {
  ArrowUp:    { x: 0,  y: -1 }, w: { x: 0,  y: -1 },
  ArrowDown:  { x: 0,  y:  1 }, s: { x: 0,  y:  1 },
  ArrowLeft:  { x: -1, y:  0 }, a: { x: -1, y:  0 },
  ArrowRight: { x: 1,  y:  0 }, d: { x: 1,  y:  0 },
};

document.addEventListener('keydown', e => {
  const key = e.key === e.key.toLowerCase() ? e.key : e.key;
  const mapped = DIRS[key] || DIRS[e.key.toLowerCase()];

  if (mapped) {
    e.preventDefault();
    // Prevent reversing into self
    if (mapped.x !== -dir.x || mapped.y !== -dir.y) {
      nextDir = mapped;
    }
    return;
  }

  if (e.key === 'p' || e.key === 'P') togglePause();
  if (e.key === 'r' || e.key === 'R') {
    if (started) restart();
  }
});

function togglePause() {
  if (!running && !paused) return;
  paused = !paused;
  pauseInd.classList.toggle('hidden', !paused);
  setStatus(paused ? '> PROCESS PAUSED...' : '> RUNNING SNAKE.EXE...');
  if (!paused) draw(); // re-draw immediately
}

function restart() {
  gameOverlay.classList.remove('active');
  overlay.classList.remove('active');
  initGame();
}

// === BUTTONS ===
startBtn.addEventListener('click', () => {
  overlay.classList.remove('active');
  started = true;
  initGame();
  draw();
});

restartBtn.addEventListener('click', restart);

// === MOBILE CONTROLS ===
function addMobileControls() {
  const wrapper = document.querySelector('.container');
  const ctrl = document.createElement('div');
  ctrl.className = 'mobile-controls';
  ctrl.innerHTML = `
    <button class="d-btn up"    data-dir="up">▲</button>
    <button class="d-btn left"  data-dir="left">◄</button>
    <button class="d-btn down"  data-dir="down">▼</button>
    <button class="d-btn right" data-dir="right">►</button>
  `;
  wrapper.appendChild(ctrl);

  const map = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };

  ctrl.querySelectorAll('.d-btn').forEach(btn => {
    btn.addEventListener('touchstart', e => {
      e.preventDefault();
      const d = map[btn.dataset.dir];
      if (d && (d.x !== -dir.x || d.y !== -dir.y)) nextDir = d;
    }, { passive: false });
  });
}

addMobileControls();

// === IDLE ANIMATION ===
function idleDraw() {
  if (!running) {
    ctx.fillStyle = '#020d04';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();

    // Animated demo snake
    const t = Date.now() / 800;
    const demoSnake = [];
    for (let i = 0; i < 8; i++) {
      demoSnake.push({
        x: Math.floor(10 + Math.cos(t - i * 0.4) * 5),
        y: Math.floor(10 + Math.sin(t - i * 0.4) * 5)
      });
    }
    demoSnake.forEach((seg, i) => {
      const alpha = 1 - i / 8 * 0.7;
      ctx.fillStyle = `rgba(0,${150 + Math.floor((1 - i / 8) * 105)},65,${alpha * 0.3})`;
      ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
    });

    requestAnimationFrame(idleDraw);
  }
}

idleDraw();