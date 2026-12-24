(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const COLS = 20;
  const ROWS = 20;
  const CELL = canvas.width / COLS;
  const $ = (id) => document.getElementById(id);
  const ui = {
    score: $('score'), high: $('highscore'), level: $('level'),
    overlay: $('overlay'), gameOverlay: $('gameOverlay'), pauseOverlay: $('pauseOverlay'),
    finalScore: $('finalScore'), resultTitle: $('resultTitle'), resultDetail: $('resultDetail'),
    newHigh: $('newHighMsg'), status: $('statusMsg'), timer: $('timer'),
    effect: $('effectText'), stats: $('statsText'), achievements: $('achievementText'),
    leaderboard: $('leaderboard'), mode: $('modeSelect'), theme: $('themeSelect'), skin: $('skinSelect'), difficulty: $('difficultySelect'), arena: $('arenaSelect'), progress: $('progressText'),
    sound: $('soundToggle'), start: $('startBtn'), restart: $('restartBtn'), pause: $('pauseBtn'), appearance: $('appearanceToggle')
  };
  const STORAGE_KEY = 'snakeArcadeDataV1';
  const MODES = {
    classic: 'Classic · score points and survive.',
    survival: 'Survival · obstacles arrive as levels increase.',
    time: 'Time Attack · score as much as possible in 90 seconds.',
    daily: 'Daily Challenge · same seeded challenge for today.',
    duel: 'Duel · beat the CPU rival to the food.',
    puzzle: 'Puzzle · collect 5 food items within 40 moves. Plan each turn carefully.'
  };
  const DIFFICULTY_SPEED = {easy:170, medium:130, hard:92};
  const SKINS = {
    classic:{body:'#00ff41',head:'#d9ffe0',unlock:0},
    ocean:{body:'#168bb8',head:'#b8f0ff',unlock:25},
    sunset:{body:'#e87536',head:'#ffe0a8',unlock:60},
    gold:{body:'#d5a21b',head:'#fff0a8',unlock:100}
  };
  const DIRECTIONS = {
    ArrowUp: {x:0,y:-1}, w:{x:0,y:-1}, ArrowDown:{x:0,y:1}, s:{x:0,y:1},
    ArrowLeft:{x:-1,y:0}, a:{x:-1,y:0}, ArrowRight:{x:1,y:0}, d:{x:1,y:0}
  };
  const safeStore = {
    read() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (_) { return {}; } },
    write(data) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) { /* Private browsing or storage disabled: play still works. */ } }
  };
  let saved = safeStore.read();
  let stats = Object.assign({games:0, food:0, best:0, scores:[], achievements:[], coins:0, xp:0, skin:'classic'}, saved);
  if (!Array.isArray(stats.scores)) stats.scores = [];
  if (!Array.isArray(stats.achievements)) stats.achievements = [];
  if (!Number.isFinite(Number(stats.best))) stats.best = 0;
  if (!Object.prototype.hasOwnProperty.call(saved, 'best')) {
    try { stats.best = Math.max(0, Number(localStorage.getItem('snakeHighScore')) || 0); } catch (_) { /* Storage is optional. */ }
  }
  let snake, rival, dir, nextDir, rivalDir, food, bonusFood, bonusFoodExpires, powerUp, obstacles, particles;
  let score = 0, level = 1, foodEaten = 0, mode = 'classic', running = false, paused = false, started = false;
  let movesRemaining = 40;
  let timerId = null, tickMs = 130, timeLeft = 90, effect = null, effectUntil = 0;
  let soundEnabled = false, audioContext = null, lastTick = 0, touchStart = null;
  let dailySeed = dateSeed();

  function dateSeed() {
    const d = new Date();
    return Number(String(d.getFullYear()) + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0'));
  }
  function random() {
    if (mode !== 'daily') return Math.random();
    dailySeed = (dailySeed * 1664525 + 1013904223) >>> 0;
    return dailySeed / 4294967296;
  }
  function persist() { safeStore.write(Object.assign(stats, {difficulty:ui.difficulty.value, arena:ui.arena.value})); }
  function baseSpeed() { return DIFFICULTY_SPEED[ui.difficulty.value] || DIFFICULTY_SPEED.medium; }
  function targetSpeed() { return Math.max(48, baseSpeed() - (level-1)*7); }
  function updateModeDescription() {
    const difficulty = ui.difficulty.options[ui.difficulty.selectedIndex].text;
    const arena = ui.arena.options[ui.arena.selectedIndex].text;
    $('modeDescription').textContent = MODES[ui.mode.value] + ' ' + difficulty + ' difficulty · ' + arena + '.';
  }
  function pad(n) { return String(Math.max(0, Math.floor(n))).padStart(6,'0'); }
  function setStatus(message) { ui.status.textContent = message; }
  function formatTime(seconds) { return String(Math.floor(seconds/60)).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0'); }

  function updatePanels() {
    ui.score.textContent = pad(score);
    ui.high.textContent = pad(stats.best);
    ui.level.textContent = String(level).padStart(2,'0');
    ui.stats.textContent = 'Games: ' + stats.games + ' · Food: ' + stats.food;
    if (ui.progress) ui.progress.textContent = 'Level ' + (Math.floor(stats.xp / 100) + 1) + ' · ' + stats.xp + ' XP · ' + stats.coins + ' coins';
    if (ui.skin) {
      Array.from(ui.skin.options).forEach(option => {
        const skin = SKINS[option.value];
        option.disabled = !skin || stats.food < skin.unlock;
        if (skin && skin.unlock > 0) option.textContent = option.value[0].toUpperCase() + option.value.slice(1) + ' · ' + skin.unlock + ' food';
      });
      if (!SKINS[stats.skin] || stats.food < SKINS[stats.skin].unlock) stats.skin = 'classic';
      ui.skin.value = stats.skin;
    }
    ui.achievements.textContent = stats.achievements.length ? stats.achievements.join(' · ') : 'No achievements yet';
    ui.effect.textContent = (effect ? effect.label + ' · ' + Math.max(0, Math.ceil((effectUntil-Date.now())/1000)) + 's' : 'None · collect glowing items') + (bonusFood ? ' · BONUS ' + Math.max(0, Math.ceil((bonusFoodExpires-Date.now())/1000)) + 's' : '');
    ui.timer.textContent = mode === 'time' ? formatTime(timeLeft) : mode === 'puzzle' ? 'MOVES ' + movesRemaining : 'LVL ' + String(level).padStart(2,'0');
    ui.leaderboard.replaceChildren();
    const top = stats.scores.slice().sort((a,b)=>b.score-a.score).slice(0,5);
    if (!top.length) {
      const li = document.createElement('li'); li.textContent = 'Play a game to set a record.'; ui.leaderboard.append(li);
    } else top.forEach((entry) => {
      const li = document.createElement('li');
      li.textContent = entry.score + ' · ' + entry.mode + ' · ' + entry.date;
      ui.leaderboard.append(li);
    });
  }
  function award(name) {
    if (!stats.achievements.includes(name)) {
      stats.achievements.push(name);
      persist();
      setStatus('> ACHIEVEMENT UNLOCKED: ' + name.toUpperCase());
    }
  }
  function playTone(frequency=520, duration=0.07) {
    if (!soundEnabled) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.045, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { soundEnabled = false; ui.sound.checked = false; }
  }

  function resetGame() {
    mode = ui.mode.value;
    const arena = ui.arena.value;
    dailySeed = dateSeed();
    snake = [{x:5,y:10},{x:4,y:10},{x:3,y:10}];
    rival = [{x:14,y:10},{x:15,y:10},{x:16,y:10}];
    dir = {x:1,y:0}; nextDir = {x:1,y:0}; rivalDir = {x:-1,y:0};
    score = 0; level = 1; foodEaten = 0; movesRemaining = 40; tickMs = baseSpeed(); timeLeft = 90; lastTick = Date.now();
    food = null; bonusFood = null; bonusFoodExpires = 0; powerUp = null; obstacles = []; particles = []; effect = null; effectUntil = 0;
    if (arena === 'obstacles' || mode === 'puzzle') obstacles = [{x:9,y:4},{x:10,y:4},{x:9,y:15},{x:10,y:15},{x:3,y:5},{x:16,y:14}];
    running = true; paused = false; started = true;
    ui.overlay.classList.remove('active'); ui.gameOverlay.classList.remove('active');
    ui.pauseOverlay.classList.add('hidden'); ui.pause.disabled = false; ui.pause.textContent = 'PAUSE';
    placeFood(); updatePanels(); setStatus('> RUNNING ' + mode.toUpperCase() + ' MODE...');
    clearInterval(timerId); timerId = setInterval(tick, tickMs);
    draw();
  }
  function occupied(x,y,includeRival=true) {
    return snake.some(s=>s.x===x&&s.y===y) ||
      (includeRival && mode==='duel' && rival.some(s=>s.x===x&&s.y===y)) ||
      obstacles.some(o=>o.x===x&&o.y===y);
  }
  function randomCell() {
    for (let i=0;i<400;i++) {
      const p={x:Math.floor(random()*COLS),y:Math.floor(random()*ROWS)};
      if (!occupied(p.x,p.y) && (!food || p.x!==food.x || p.y!==food.y) && (!bonusFood || p.x!==bonusFood.x || p.y!==bonusFood.y) && (!powerUp || p.x!==powerUp.x || p.y!==powerUp.y)) return p;
    }
    return null;
  }
  function placeFood() { food = randomCell(); if (!food) endGame('BOARD CLEARED'); }
  function spawnPowerUp() {
    const p = randomCell();
    if (!p) return;
    const types = [
      {type:'speed',label:'SPEED BOOST',color:'#ffb700',duration:6500},
      {type:'slow',label:'SLOW MOTION',color:'#54d9ff',duration:8000},
      {type:'shield',label:'SHIELD',color:'#c58bff',duration:10000},
      {type:'magnet',label:'FOOD MAGNET',color:'#ff70bd',duration:7000},
      {type:'double',label:'DOUBLE SCORE',color:'#ffe45e',duration:9000},
      {type:'ghost',label:'OBSTACLE PHASE',color:'#9fffe0',duration:7000}
    ];
    powerUp = Object.assign(p, types[Math.floor(random()*types.length)]);
  }
  function spawnBonusFood(){
    if(bonusFood)return;
    const p=randomCell();
    if(!p)return;
    bonusFood=p;bonusFoodExpires=Date.now()+8000;
    setStatus('> BONUS STAR SPAWNED · 8 SECONDS');
  }

  function addObstacle() {
    const p=randomCell();
    if (p && !snake.some(s=>Math.abs(s.x-p.x)+Math.abs(s.y-p.y)<4)) obstacles.push(p);
  }
  function setDirection(next, current) {
    if (next.x !== -current.x || next.y !== -current.y) return next;
    return current;
  }
  function moveRival() {
    if (mode !== 'duel') return;
    const head=rival[0];
    const options=[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}]
      .filter(d=>d.x!==-rivalDir.x||d.y!==-rivalDir.y)
      .sort((a,b)=>distance(head.x+a.x,head.y+a.y,food)-distance(head.x+b.x,head.y+b.y,food));
    const safe=options.find(d=>{
      const x=head.x+d.x,y=head.y+d.y;
      return x>=0&&x<COLS&&y>=0&&y<ROWS&&!obstacles.some(o=>o.x===x&&o.y===y)&&
        !rival.slice(0,-1).some(s=>s.x===x&&s.y===y)&&!snake.some(s=>s.x===x&&s.y===y);
    });
    if (safe) rivalDir=safe;
    const next={x:head.x+rivalDir.x,y:head.y+rivalDir.y};
    if(ui.arena.value==='wrap'){next.x=(next.x+COLS)%COLS;next.y=(next.y+ROWS)%ROWS;}
    if((ui.arena.value!=='wrap'&&(next.x<0||next.x>=COLS||next.y<0||next.y>=ROWS))||obstacles.some(o=>o.x===next.x&&o.y===next.y)) {
      rival=[{x:14,y:10},{x:15,y:10},{x:16,y:10}]; rivalDir={x:-1,y:0}; return;
    }
    rival.unshift(next);
    if(food&&next.x===food.x&&next.y===food.y){ playTone(260); placeFood(); } else rival.pop();
  }
  function distance(x,y,p) { return p ? Math.abs(x-p.x)+Math.abs(y-p.y) : 0; }

  function tick() {
    if (!running || paused) return;
    const now=Date.now();
    if(effect&&now>=effectUntil){effect=null;tickMs=targetSpeed();reschedule();}
    if(bonusFood&&now>=bonusFoodExpires){bonusFood=null;bonusFoodExpires=0;setStatus('> BONUS FOOD EXPIRED');}
    dir=nextDir;
    const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
    if (ui.arena.value === 'wrap') { head.x=(head.x+COLS)%COLS; head.y=(head.y+ROWS)%ROWS; }
    const eating=food&&head.x===food.x&&head.y===food.y;
    const bonusEating=bonusFood&&head.x===bonusFood.x&&head.y===bonusFood.y;
    const body=(eating||bonusEating)?snake:snake.slice(0,-1);
    const hitWall=ui.arena.value!=='wrap'&&(head.x<0||head.x>=COLS||head.y<0||head.y>=ROWS);
    const hitBody=body.some(s=>s.x===head.x&&s.y===head.y);
    const hitObstacle=!(effect&&effect.type==='ghost')&&obstacles.some(o=>o.x===head.x&&o.y===head.y);
    if(hitWall||hitBody||hitObstacle){
      if(effect&&effect.type==='shield'){
        effect=null;effectUntil=0;snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];
        dir={x:1,y:0};nextDir={x:1,y:0};setStatus('> SHIELD ABSORBED A HIT');updatePanels();draw();return;
      } else return endGame('PROCESS TERMINATED');
    }
    snake.unshift(head);
    if(mode==='puzzle') movesRemaining--;
    if(eating){
      const foodMultiplier=effect&&effect.type==='double'?2:1;
      score+=10*level*foodMultiplier;stats.food++;stats.coins+=(mode==='daily'?2:1)*foodMultiplier;stats.xp+=10*foodMultiplier;foodEaten++;spawnParticles(food.x,food.y);playTone(740);
      if(stats.food>=25)award('Collector');
      if(stats.food>=100)award('Master Collector');
      persist();
      if(foodEaten%5===0) spawnPowerUp();
      if(foodEaten%4===0 && mode!=='puzzle') spawnBonusFood();
      if((mode==='survival'||mode==='daily'||ui.arena.value==='obstacles') && foodEaten%5===0) addObstacle();
      const newLevel=Math.floor(score/100)+1;
      if(newLevel>level){level=newLevel;tickMs=targetSpeed();if(effect&&effect.type==='speed')tickMs=Math.max(42,tickMs*0.65);if(effect&&effect.type==='slow')tickMs=Math.min(280,tickMs*1.55);award('Level Up');reschedule();}
      if(powerUp&&head.x===powerUp.x&&head.y===powerUp.y) activatePowerUp();
      if(mode==='puzzle' && foodEaten>=5) return endGame('PUZZLE SOLVED');
      placeFood();
      if(score>=50) award('First Bite');
    } else if(bonusEating){
      const bonusMultiplier=effect&&effect.type==='double'?2:1;
      score+=50*level*bonusMultiplier;stats.food++;stats.coins+=5*bonusMultiplier;stats.xp+=25*bonusMultiplier;bonusFood=null;bonusFoodExpires=0;
      spawnParticles(head.x,head.y);playTone(980,.12);award('Bonus Hunter');persist();setStatus('> BONUS FOOD COLLECTED · +' +(50*level)+' POINTS');
    } else snake.pop();
    if(powerUp&&head.x===powerUp.x&&head.y===powerUp.y) activatePowerUp();
    if(effect&&effect.type==='magnet'&&food&&distance(head.x,head.y,food)<=1){score+=10*level;stats.food++;placeFood();spawnParticles(head.x,head.y);}
    if(mode==='puzzle' && movesRemaining<=0 && foodEaten<5)return endGame('PUZZLE FAILED');
    moveRival();
    if(mode==='time'){
      if(now-lastTick>=1000){timeLeft--;lastTick=now;}
      if(timeLeft<=0)return endGame('TIME EXPIRED');
    }
    if(snake.length>=30)award('Long Runner');
    updatePanels();draw();
  }
  function activatePowerUp(){
    if(!powerUp)return;
    effect={type:powerUp.type,label:powerUp.label};
    effectUntil=Date.now()+powerUp.duration;
    if(effect.type==='speed')tickMs=Math.max(42,targetSpeed()*0.65);
    if(effect.type==='slow')tickMs=Math.min(280,targetSpeed()*1.55);
    if(effect.type==='double')setStatus('> SCORE AND REWARDS DOUBLED');
    if(effect.type==='ghost')setStatus('> OBSTACLES CAN BE PHASED THROUGH');
    powerUp=null;reschedule();playTone(920);setStatus('> '+effect.label+' ACTIVATED');
  }
  function reschedule(){if(running&&!paused){clearInterval(timerId);timerId=setInterval(tick,tickMs);}}
  function spawnParticles(x,y){
    for(let i=0;i<10;i++){const a=Math.PI*2*i/10;particles.push({x:x*CELL+CELL/2,y:y*CELL+CELL/2,vx:Math.cos(a)*2.2,vy:Math.sin(a)*2.2,life:1});}
  }

  function draw(){
    const lightMode = document.body.dataset.appearance === 'light';
    const boardBg = lightMode ? '#f7fbf8' : '#020d04';
    const gridColor = lightMode ? 'rgba(20,100,55,.12)' : 'rgba(0,255,65,.06)';
    const snakeColor = lightMode ? '#087a3c' : '#00ff41';
    const snakeHeadColor = lightMode ? '#174a30' : '#d9ffe0';
    ctx.fillStyle=boardBg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle=gridColor;ctx.lineWidth=.5;
    for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*CELL,0);ctx.lineTo(x*CELL,canvas.height);ctx.stroke();}
    for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*CELL);ctx.lineTo(canvas.width,y*CELL);ctx.stroke();}
    obstacles.forEach(o=>{ctx.fillStyle=lightMode?'#d94b58':'#ff5964';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.fillRect(o.x*CELL+2,o.y*CELL+2,CELL-4,CELL-4);});
    if(food){ctx.fillStyle='#ff3131';ctx.shadowColor='#ff3131';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(food.x*CELL+CELL/2,food.y*CELL+CELL/2,CELL*.32,0,Math.PI*2);ctx.fill();}
    if(bonusFood){const cx=bonusFood.x*CELL+CELL/2,cy=bonusFood.y*CELL+CELL/2;ctx.fillStyle='#ffd84a';ctx.shadowColor='#ffd84a';ctx.shadowBlur=18;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?CELL*.16:CELL*.38;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();}
    if(powerUp){ctx.fillStyle=powerUp.color;ctx.shadowColor=powerUp.color;ctx.shadowBlur=16;ctx.fillRect(powerUp.x*CELL+4,powerUp.y*CELL+4,CELL-8,CELL-8);}
    const skin = SKINS[stats.skin] || SKINS.classic;
    drawSnake(snake,skin.body,skin.head);
    if(mode==='duel')drawSnake(rival,'#168bb8',lightMode?'#164e68':'#48cfff');
    ctx.shadowBlur=0;
    particles=particles.filter(p=>p.life>0);
    particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.life-=.08;ctx.globalAlpha=p.life;ctx.fillStyle='#ffb700';ctx.fillRect(p.x,p.y,3,3);});
    ctx.globalAlpha=1;ctx.shadowBlur=0;
  }
  function drawSnake(parts,color,headColor='#d9ffe0'){
    parts.forEach((s,i)=>{ctx.fillStyle=i===0?headColor:color;ctx.shadowColor=color;ctx.shadowBlur=i===0?13:2;ctx.fillRect(s.x*CELL+2,s.y*CELL+2,CELL-4,CELL-4);});
  }
  function endGame(reason){
    if(!running)return;
    running=false;clearInterval(timerId);ui.pause.disabled=true;
    stats.games++;
    stats.xp += Math.max(5, Math.floor(score / 10));
    stats.coins += Math.floor(score / 50);
    const isBest=score>stats.best;
    if(isBest)stats.best=score;
    stats.scores.push({score,mode,date:new Date().toLocaleDateString()});
    stats.scores=stats.scores.sort((a,b)=>b.score-a.score).slice(0,20);
    if(stats.games>=1)award('First Run');
    if(score>=200)award('Survivor');
    persist();updatePanels();
    ui.finalScore.textContent=pad(score);ui.resultTitle.textContent=reason;
    ui.resultDetail.textContent=MODES[mode]+' · '+(mode==='duel'?'Blue = CPU rival':mode==='puzzle'?'Collected '+foodEaten+'/5 food in '+(40-movesRemaining)+' moves':'');
    ui.newHigh.classList.toggle('hidden',!isBest);
    ui.gameOverlay.classList.add('active');ui.pauseOverlay.classList.add('hidden');
    setStatus('> GAME SESSION COMPLETE');playTone(180,.18);
  }
  function togglePause(){
    if(!started||!running)return;
    paused=!paused;ui.pauseOverlay.classList.toggle('hidden',!paused);
    ui.pause.textContent=paused?'RESUME':'PAUSE';
    setStatus(paused?'> GAME PAUSED':' > GAME RESUMED');
    if(!paused){draw();} 
  }
  function restart(){resetGame();}
  function queueDirection(d,playerTwo=false){
    if(!running||paused)return;
    if(playerTwo&&mode==='duel')rivalDir=setDirection(d,rivalDir);
    else nextDir=setDirection(d,dir);
  }

  document.addEventListener('keydown',(event)=>{
    const key=event.key.length===1?event.key.toLowerCase():event.key;
    if(DIRECTIONS[key]){event.preventDefault();queueDirection(DIRECTIONS[key]);return;}
    if(key==='p')togglePause();
    if(key==='r'&&started)restart();
    if(key==='m'){soundEnabled=!soundEnabled;ui.sound.checked=soundEnabled;}
  });
  ui.start.addEventListener('click',resetGame);
  ui.restart.addEventListener('click',resetGame);
  ui.pause.addEventListener('click',togglePause);
  ui.mode.addEventListener('change',()=>{
    updateModeDescription();
    if(started&&running)resetGame();
  });
  ui.difficulty.addEventListener('change',()=>{
    persist();
    updateModeDescription();
    if(started&&running)resetGame();
  });
  ui.arena.addEventListener('change',()=>{
    persist();
    updateModeDescription();
    if(started&&running)resetGame();
  });
  ui.theme.addEventListener('change',()=>{document.body.dataset.theme=ui.theme.value;safeStore.write(Object.assign(stats,{theme:ui.theme.value}));});
  ui.skin.addEventListener('change',()=>{
    const selected=SKINS[ui.skin.value];
    if(!selected || stats.food<selected.unlock){ui.skin.value=stats.skin;setStatus('> SKIN LOCKED · COLLECT MORE FOOD');return;}
    stats.skin=ui.skin.value;persist();draw();setStatus('> EQUIPPED '+ui.skin.value.toUpperCase()+' SKIN');
  });
  ui.sound.addEventListener('change',()=>{soundEnabled=ui.sound.checked;playTone();});
  function setAppearance(appearance) {
    const light = appearance === 'light';
    document.body.dataset.appearance = light ? 'light' : 'dark';
    if (ui.appearance) {
      ui.appearance.setAttribute('aria-pressed', String(light));
      ui.appearance.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
      const icon = ui.appearance.querySelector('span:first-child');
      const label = ui.appearance.querySelector('.appearance-label');
      if (icon) icon.textContent = light ? '☾' : '☀';
      if (label) label.textContent = light ? 'DARK MODE' : 'LIGHT MODE';
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', light ? '#edf5f0' : '#07130f');
    try { safeStore.write(Object.assign(stats, {appearance: light ? 'light' : 'dark'})); } catch (_) { /* Appearance is optional. */ }
  }
  if (ui.appearance) {
    ui.appearance.addEventListener('click', () => {
      setAppearance(document.body.dataset.appearance === 'light' ? 'dark' : 'light');
    });
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause();});
  canvas.addEventListener('touchstart',(event)=>{
    const t=event.changedTouches[0];touchStart={x:t.clientX,y:t.clientY};
  },{passive:true});
  canvas.addEventListener('touchend',(event)=>{
    if(!touchStart)return;
    const t=event.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))>18)queueDirection(Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)});
    touchStart=null;
  },{passive:true});
  const touchDirections={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  document.querySelectorAll('.d-btn').forEach((button)=>{
    button.addEventListener('pointerdown',(event)=>{
      event.preventDefault();
      const direction=touchDirections[button.dataset.dir];
      if(direction)queueDirection(direction);
    });
  });

  // Local save backup: export/import progress without accounts or a server.
  function exportProgress() {
    const payload = {format:'snake-arcade-save',version:1,exportedAt:new Date().toISOString(),data:safeStore.read()};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url;link.download='snake-arcade-progress.json';document.body.append(link);link.click();link.remove();
    URL.revokeObjectURL(url);setStatus('> PROGRESS BACKUP EXPORTED');
  }
  function importProgress(file) {
    if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try {
        const parsed=JSON.parse(String(reader.result||''));
        if(parsed.format!=='snake-arcade-save'||parsed.version!==1||!parsed.data||typeof parsed.data!=='object'||Array.isArray(parsed.data)) throw new Error('Invalid save');
        const incoming=parsed.data;
        const numeric=['games','food','best','coins','xp'];
        numeric.forEach(key=>{if(incoming[key]!==undefined&&(!Number.isFinite(Number(incoming[key]))||Number(incoming[key])<0))throw new Error('Invalid progress values');});
        if(incoming.scores!==undefined&&(!Array.isArray(incoming.scores)||incoming.scores.length>100||incoming.scores.some(x=>!x||!Number.isFinite(Number(x.score))||Number(x.score)<0||typeof x.mode!=='string')))throw new Error('Invalid score history');
        if(incoming.achievements!==undefined&&(!Array.isArray(incoming.achievements)||incoming.achievements.length>200||incoming.achievements.some(x=>typeof x!=='string')))throw new Error('Invalid achievements');
        const merged=Object.assign({},safeStore.read(),incoming);
        safeStore.write(merged);stats=Object.assign({games:0,food:0,best:0,scores:[],achievements:[],coins:0,xp:0,skin:'classic'},merged);
        if(!Array.isArray(stats.scores))stats.scores=[];
        if(!Array.isArray(stats.achievements))stats.achievements=[];
        if(!SKINS[stats.skin])stats.skin='classic';
        if(merged.difficulty&&DIFFICULTY_SPEED[merged.difficulty])ui.difficulty.value=merged.difficulty;
        if(['walls','wrap','obstacles'].includes(merged.arena))ui.arena.value=merged.arena;
        if(merged.theme){ui.theme.value=merged.theme;document.body.dataset.theme=merged.theme;}
        setAppearance(merged.appearance==='light'?'light':'dark');
        persist();updatePanels();updateModeDescription();draw();
        setStatus('> PROGRESS RESTORED FROM BACKUP');
      } catch (_) { setStatus('> IMPORT FAILED · INVALID SNAKE SAVE FILE'); }
    };
    reader.readAsText(file);
  }
  const exportButton=$('exportSaveBtn'), importButton=$('importSaveBtn'), saveFile=$('saveFileInput');
  if(exportButton)exportButton.addEventListener('click',exportProgress);
  if(importButton&&saveFile)importButton.addEventListener('click',()=>saveFile.click());
  if(saveFile)saveFile.addEventListener('change',()=>{importProgress(saveFile.files&&saveFile.files[0]);saveFile.value='';});
  if('serviceWorker' in navigator && location.protocol!=='file:') {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
  }

  if(saved.theme){ui.theme.value=saved.theme;document.body.dataset.theme=saved.theme;}
  if(saved.skin && SKINS[saved.skin]) stats.skin=saved.skin;
  if(saved.difficulty && DIFFICULTY_SPEED[saved.difficulty]) ui.difficulty.value=saved.difficulty;
  if(['walls','wrap','obstacles'].includes(saved.arena)) ui.arena.value=saved.arena;
  setAppearance(saved.appearance === 'light' ? 'light' : 'dark');
  updatePanels();
  updateModeDescription();
  setStatus('> AWAITING INPUT...');
  draw();
})();