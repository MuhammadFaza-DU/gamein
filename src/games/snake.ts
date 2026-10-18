import {
  createLoop,
  isEditableTarget,
  readPalette,
  watchTheme,
  withAlpha,
  type GameController,
  type GameHooks,
  type GameStatus,
  type GamePalette,
} from './engine';

export const SNAKE_GRID = 24;
export const SNAKE_START_SEGMENTS = 3;
export const SNAKE_FOOD_PER_LEVEL = 5;

/** Level Snake = 1 + floor(foodEaten / 5). */
export function snakeLevel(foodEaten: number): number {
  return 1 + Math.floor(Math.max(0, foodEaten) / SNAKE_FOOD_PER_LEVEL);
}

/** Interval langkah (ms): max(60, 180 - (level-1) * 24). */
export function snakeStepMs(level: number): number {
  return Math.max(60, 180 - (Math.max(1, Math.floor(level)) - 1) * 24);
}

/**
 * Total skor Snake = sigma 10 x level per makanan.
 * Level tiap makanan diturunkan dari jumlah makanan sebelumnya
 * (level = 1 + floor(foodIndex / 5)), jadi hasil adalah fungsi murni dari
 * `foodEaten`; `level` (level saat ini sesuai kontrak) membatasi level yang
 * dipakai makanan pada kelompok yang belum penuh, sehingga pemanggilan
 * bertahap oleh game tetap konsisten dengan sigma.
 */
export function snakeScore(foodEaten: number, level: number): number {
  const foods = Math.max(0, Math.floor(foodEaten));
  const complete = Math.floor(foods / SNAKE_FOOD_PER_LEVEL);
  const remainder = foods % SNAKE_FOOD_PER_LEVEL;
  const currentLevel = Math.max(1, Math.floor(level));
  const levelAtRemainder = Math.min(currentLevel, complete + 1);
  const scoreComplete = 25 * complete * (complete + 1);
  return scoreComplete + remainder * 10 * levelAtRemainder;
}

interface Cell {
  x: number;
  y: number;
}

export interface SnakeOptions {
  canvas: HTMLCanvasElement;
  hooks?: GameHooks;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Snake di atas Canvas 2D: grid 24 x 24, mulai 3 segmen, panah/WASD + swipe.
 * Skor mengikuti snakeScore; level mengikuti snakeLevel (naik tiap 5 makanan).
 */
export function createSnake({ canvas, hooks = {} }: SnakeOptions): GameController {
  const ctx = canvas.getContext('2d');
  let palette: GamePalette = readPalette();

  const columns = SNAKE_GRID;
  const rows = SNAKE_GRID;
  const cellW = canvas.width / columns;
  const cellH = canvas.height / rows;

  let snake: Cell[] = [];
  let direction: Cell = { x: 1, y: 0 };
  let pending: Cell[] = [];
  let food: Cell = { x: 0, y: 0 };
  let foodEaten = 0;
  let score = 0;
  let level = 1;
  let status: GameStatus = 'ready';
  let elapsed = 0;
  let emittedSecond = 0;
  let accumulator = 0;
  let stepMs = snakeStepMs(1);

  const loop = createLoop((dt) => {
    elapsed += dt;
    accumulator += dt;
    const interval = stepMs / 1000;
    while (accumulator >= interval) {
      accumulator -= interval;
      step();
      if (status !== 'playing') break;
    }
    if (Math.floor(elapsed) !== emittedSecond) {
      emittedSecond = Math.floor(elapsed);
      hooks.onTime?.(emittedSecond);
    }
    draw();
  });

  function isOpposite(a: Cell, b: Cell): boolean {
    return a.x + b.x === 0 && a.y + b.y === 0;
  }

  function randomFood(): Cell {
    const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
    const free: Cell[] = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) return { x: 0, y: 0 };
    return free[Math.floor(Math.random() * free.length)];
  }

  function setStatus(next: GameStatus): void {
    status = next;
    hooks.onStatus?.(next);
  }

  function emitStats(): void {
    hooks.onScore?.(score);
    hooks.onLevel?.(String(level));
  }

  function setDirection(next: Cell): void {
    const last = pending.length > 0 ? pending[pending.length - 1] : direction;
    if (isOpposite(next, last)) return;
    if (pending.length < 2) pending.push(next);
  }

  function step(): void {
    while (pending.length > 0) {
      const next = pending.shift() as Cell;
      if (!isOpposite(next, direction)) {
        direction = next;
        break;
      }
    }
    const head = snake[0];
    const next: Cell = { x: head.x + direction.x, y: head.y + direction.y };

    const willEat = next.x === food.x && next.y === food.y;
    const body = willEat ? snake : snake.slice(0, snake.length - 1);
    const hitsSelf = body.some((segment) => segment.x === next.x && segment.y === next.y);
    const hitsWall = next.x < 0 || next.y < 0 || next.x >= columns || next.y >= rows;

    if (hitsWall || hitsSelf) {
      loop.stop();
      setStatus('over');
      draw();
      return;
    }

    snake.unshift(next);
    if (willEat) {
      foodEaten += 1;
      level = snakeLevel(foodEaten);
      stepMs = snakeStepMs(level);
      score = snakeScore(foodEaten, level);
      food = randomFood();
      emitStats();
    } else {
      snake.pop();
    }
  }

  function draw(): void {
    if (!ctx) return;
    const { width, height } = canvas;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = withAlpha(palette.era1970, 0.05);
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = withAlpha(palette.border, 0.55);
    ctx.lineWidth = 1;
    for (let x = 1; x < columns; x += 1) {
      const px = Math.round(x * cellW) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    for (let y = 1; y < rows; y += 1) {
      const py = Math.round(y * cellH) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }

    const foodRadius = Math.min(cellW, cellH) * 0.3;
    ctx.fillStyle = palette.era1960;
    ctx.beginPath();
    ctx.arc(
      (food.x + 0.5) * cellW,
      (food.y + 0.5) * cellH,
      foodRadius,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    const inset = Math.max(2, Math.min(cellW, cellH) * 0.1);
    snake.forEach((segment, index) => {
      const x = segment.x * cellW + inset;
      const y = segment.y * cellH + inset;
      const w = cellW - inset * 2;
      const h = cellH - inset * 2;
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = index === 0 ? 1 : Math.max(0.35, 0.75 - index * 0.1);
      drawRoundedRect(ctx, x, y, w, h, Math.min(cellW, cellH) * 0.25);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function resetState(): void {
    const midY = Math.floor(rows / 2);
    const headX = Math.floor(columns / 2);
    snake = [];
    for (let i = 0; i < SNAKE_START_SEGMENTS; i += 1) {
      snake.push({ x: headX - i, y: midY });
    }
    direction = { x: 1, y: 0 };
    pending = [];
    foodEaten = 0;
    score = 0;
    level = 1;
    stepMs = snakeStepMs(level);
    elapsed = 0;
    emittedSecond = 0;
    accumulator = 0;
    food = randomFood();
    draw();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (status !== 'playing' || isEditableTarget(event.target)) return;
    const key = event.key;
    const map: Record<string, Cell> = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      w: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      d: { x: 1, y: 0 },
      W: { x: 0, y: -1 },
      S: { x: 0, y: 1 },
      A: { x: -1, y: 0 },
      D: { x: 1, y: 0 },
    };
    const next = map[key];
    if (!next) return;
    event.preventDefault();
    setDirection(next);
  }

  let touchStart: { x: number; y: number } | null = null;
  const SWIPE_MIN = 24;

  function onTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (touch) touchStart = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchEnd(event: TouchEvent): void {
    if (!touchStart || status !== 'playing') {
      touchStart = null;
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
    } else {
      setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  const stopThemeWatch = watchTheme(() => {
    palette = readPalette();
    draw();
  });

  resetState();
  hooks.onScore?.(0);
  hooks.onLevel?.(String(level));
  hooks.onTime?.(0);

  return {
    start() {
      resetState();
      setStatus('playing');
      loop.start();
    },
    pause() {
      if (status !== 'playing') return;
      loop.stop();
      setStatus('paused');
    },
    resume() {
      if (status !== 'paused') return;
      setStatus('playing');
      loop.start();
    },
    reset() {
      loop.stop();
      resetState();
      setStatus('ready');
      emitStats();
      hooks.onTime?.(0);
    },
    destroy() {
      loop.stop();
      stopThemeWatch();
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchend', onTouchEnd);
    },
    status() {
      return status;
    },
  };
}
