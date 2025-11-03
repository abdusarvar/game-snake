(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');

  const gridSize = 24; // number of cells per row/column
  const cellSize = Math.floor(canvas.width / gridSize);
  const speedStartMs = 140;
  const speedMinMs = 70;
  const speedStepMs = 6;

  const Direction = Object.freeze({
    Up: 'Up',
    Down: 'Down',
    Left: 'Left',
    Right: 'Right'
  });

  /** @type {{x:number,y:number}[]} */
  let snake = [];
  /** @type {{x:number,y:number}} */
  let food = { x: 0, y: 0 };
  /** @type {keyof typeof Direction} */
  let direction = Direction.Right;
  /** @type {keyof typeof Direction|null} */
  let nextDirection = null;
  let score = 0;
  let paused = false;
  let gameOver = false;
  let tickMs = speedStartMs;
  let hasStarted = false;
  /** @type {{x:number,y:number}[]} */
  let bombs = [];
  const bombSpawnIntervalMs = 4000;
  let bombLastSpawnTs = 0;

  function resetGame(autoUnpause = true) {
    snake = [
      { x: 6, y: 12 },
      { x: 5, y: 12 },
      { x: 4, y: 12 }
    ];
    direction = Direction.Right;
    nextDirection = null;
    score = 0;
    tickMs = speedStartMs;
    gameOver = false;
    paused = !autoUnpause;
    hasStarted = autoUnpause;
    bombs = [];
    bombLastSpawnTs = 0;
    spawnFood();
    updateScore();
    updateUiButtons();
  }

  function updateScore() {
    scoreEl.textContent = String(score);
  }

  function spawnFood() {
    while (true) {
      const x = Math.floor(Math.random() * gridSize);
      const y = Math.floor(Math.random() * gridSize);
      const onSnake = snake.some(seg => seg.x === x && seg.y === y);
      if (!onSnake) {
        food = { x, y };
        return;
      }
    }
  }

  function setDirectionFromKey(key) {
    const keyMap = {
      ArrowUp: Direction.Up,
      KeyW: Direction.Up,
      ArrowDown: Direction.Down,
      KeyS: Direction.Down,
      ArrowLeft: Direction.Left,
      KeyA: Direction.Left,
      ArrowRight: Direction.Right,
      KeyD: Direction.Right
    };
    const code = keyMap[key];
    if (!code) return;

    // Prevent reversing into itself
    if (
      (direction === Direction.Up && code === Direction.Down) ||
      (direction === Direction.Down && code === Direction.Up) ||
      (direction === Direction.Left && code === Direction.Right) ||
      (direction === Direction.Right && code === Direction.Left)
    ) {
      return;
    }
    nextDirection = code;
  }

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (gameOver) {
        resetGame(true);
      } else if (!hasStarted) {
        resetGame(true);
      } else {
        paused = !paused;
        updateUiButtons();
      }
      return;
    }
    if (e.code === 'KeyR') {
      resetGame(true);
      return;
    }
    setDirectionFromKey(e.code);
  });

  function isOccupied(x, y) {
    if (snake.some(seg => seg.x === x && seg.y === y)) return true;
    if (food.x === x && food.y === y) return true;
    if (bombs.some(b => b.x === x && b.y === y)) return true;
    return false;
  }

  function getMaxBombs() {
    return Math.min(6, 2 + Math.floor(score / 4));
  }

  function spawnBomb() {
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.floor(Math.random() * gridSize);
      const y = Math.floor(Math.random() * gridSize);
      if (!isOccupied(x, y)) {
        bombs.push({ x, y });
        return true;
      }
    }
    return false;
  }

  // Touch controls for mobile
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 24) return; // small move ignored
    if (absX > absY) {
      setDirectionFromKey(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    } else {
      setDirectionFromKey(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    touchStart = null;
  }, { passive: true });

  function step() {
    if (paused || gameOver) return;

    if (nextDirection) {
      direction = nextDirection;
      nextDirection = null;
    }

    const head = snake[0];
    const next = { x: head.x, y: head.y };
    if (direction === Direction.Up) next.y -= 1;
    if (direction === Direction.Down) next.y += 1;
    if (direction === Direction.Left) next.x -= 1;
    if (direction === Direction.Right) next.x += 1;

    // Wall collision
    if (next.x < 0 || next.x >= gridSize || next.y < 0 || next.y >= gridSize) {
      gameOver = true;
      return;
    }
    // Self collision
    if (snake.some(seg => seg.x === next.x && seg.y === next.y)) {
      gameOver = true;
      return;
    }
    // Bomb collision
    if (bombs.some(b => b.x === next.x && b.y === next.y)) {
      gameOver = true;
      return;
    }

    snake.unshift(next);
    const ate = (next.x === food.x && next.y === food.y);
    if (ate) {
      score += 1;
      updateScore();
      spawnFood();
      tickMs = Math.max(speedMinMs, tickMs - speedStepMs);
      // After eating, try to add a bomb up to max
      if (bombs.length < getMaxBombs()) {
        spawnBomb();
      }
    } else {
      snake.pop();
    }
  }

  function drawGrid() {
    ctx.strokeStyle = '#242945';
    ctx.lineWidth = 1;
    for (let i = 1; i < gridSize; i++) {
      const p = i * cellSize + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(canvas.width, p);
      ctx.stroke();
    }
  }

  function drawSnake() {
    for (let i = 0; i < snake.length; i++) {
      const seg = snake[i];
      const x = seg.x * cellSize;
      const y = seg.y * cellSize;
      ctx.fillStyle = i === 0 ? '#5ad56a' : '#7efc8a';
      ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
    }
  }

  function drawFood() {
    const x = food.x * cellSize;
    const y = food.y * cellSize;
    const r = Math.floor(cellSize / 2) - 2;
    ctx.beginPath();
    ctx.fillStyle = '#ff6a6a';
    ctx.arc(x + cellSize / 2, y + cellSize / 2, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBombs() {
    for (const b of bombs) {
      const x = b.x * cellSize;
      const y = b.y * cellSize;
      // Base body
      ctx.fillStyle = '#2a2f55';
      ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);
      // Fuse
      ctx.fillStyle = '#ffb84d';
      ctx.fillRect(x + cellSize / 2 - 2, y + 3, 4, Math.max(4, cellSize / 4));
      // Cap
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(x + 4, y + cellSize / 2, cellSize - 8, Math.max(4, cellSize / 4));
    }
  }

  function drawOverlay(text, subtext) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#eef1ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px ui-sans-serif, system-ui, -apple-system, Segoe UI';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 - 12);
    ctx.font = '16px ui-sans-serif, system-ui, -apple-system, Segoe UI';
    ctx.fillStyle = '#cdd3ff';
    ctx.fillText(subtext, canvas.width / 2, canvas.height / 2 + 18);
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawSnake();
    drawFood();
    drawBombs();

    if (!hasStarted && !gameOver) {
      drawOverlay('Готово к старту', 'Нажмите «Начать» или Space');
    } else if (paused) {
      drawOverlay('Пауза', 'Нажмите Space для продолжения');
    } else if (gameOver) {
      drawOverlay('Игра окончена', 'Нажмите R для перезапуска');
    }
  }

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (paused) {
      render();
      last = ts;
      return;
    }
    if (ts - last >= tickMs) {
      step();
      render();
      last = ts;
    }
    // Periodically spawn bombs up to cap
    if (!paused && !gameOver && hasStarted) {
      const cap = getMaxBombs();
      if (bombs.length < cap && (bombLastSpawnTs === 0 || ts - bombLastSpawnTs >= bombSpawnIntervalMs)) {
        if (spawnBomb()) {
          bombLastSpawnTs = ts;
        }
      }
    }
  }

  // Resize handling to keep crisp grid on HiDPI and responsive canvas size
  function fitCanvasToCssSize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.round(rect.width * ratio);
    const targetH = Math.round(rect.height * ratio);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }
  window.addEventListener('resize', () => {
    fitCanvasToCssSize();
    render();
  });

  // UI Buttons
  const startBtn = document.getElementById('btn-start');
  const pauseBtn = document.getElementById('btn-pause');

  function updateUiButtons() {
    if (startBtn) {
      startBtn.textContent = (!hasStarted || gameOver) ? 'Начать' : 'Начать заново';
    }
    if (pauseBtn) {
      pauseBtn.textContent = paused ? 'Продолжить' : 'Пауза';
      pauseBtn.disabled = !hasStarted || gameOver;
    }
  }

  if (startBtn) {
    startBtn.addEventListener('click', () => {
      resetGame(true); // если не начата или игра окончена — начнём заново; если идёт — перезапуск
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (!hasStarted || gameOver) return;
      paused = !paused;
      updateUiButtons();
    });
  }

  // Initial state: show ready overlay until user starts
  resetGame(false);
  fitCanvasToCssSize();
  requestAnimationFrame(loop);
})();


