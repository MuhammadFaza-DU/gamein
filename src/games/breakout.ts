import {
  clamp,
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

export const BREAKOUT_LEVELS = 5;
export const BREAKOUT_LIVES = 3;
export const BREAKOUT_BRICK_COLS = 10;
export const BREAKOUT_BRICK_ROWS = 6;
export const BREAKOUT_BASE_SPEED = 300;

/** Poin per bata = 1 x level. */
export function breakoutBrickPoints(level: number): number {
  return Math.max(1, Math.floor(level));
}

/** Bonus level bersih (tanpa kehilangan nyawa): +100. */
export function breakoutClearBonus(): number {
  return 100;
}

/** Kecepatan bola = 300 px/s, +12% per level. */
export function breakoutBallSpeed(level: number): number {
  return BREAKOUT_BASE_SPEED * Math.pow(1.12, Math.max(1, Math.floor(level)) - 1);
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  alive: boolean;
}

export interface BreakoutOptions {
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

const ROW_TOKENS = ['era1970', 'era1970', 'era1980', 'era1980', 'era1990', 'era1990'] as const;
const ROW_ALPHA = [0.9, 0.84, 0.78, 0.72, 0.66, 0.6];

/**
 * Breakout di atas Canvas 2D: 10 x 6 bata, 5 level, 3 nyawa, paddle
 * panah/mouse/drag. Bata bernilai 1 x level; level bersih tanpa kehilangan
 * nyawa mendapat bonus +100.
 */
export function createBreakout({ canvas, hooks = {} }: BreakoutOptions): GameController {
  const ctx = canvas.getContext('2d');
  let palette: GamePalette = readPalette();

  const width = canvas.width;
  const height = canvas.height;
  const wall = 0;

  const paddle = { x: (width - 160) / 2, y: height - 40, w: 160, h: 12 };
  const paddleSpeed = 540;
  const ball = { x: paddle.x + paddle.w / 2, y: paddle.y - 9, r: 9, vx: 0, vy: 0 };

  const brick = {
    marginX: Math.round(width * 0.045),
    gapX: 8,
    gapY: 8,
    height: 22,
    top: Math.round(height * 0.073),
  };
  const brickW =
    (width - brick.marginX * 2 - (BREAKOUT_BRICK_COLS - 1) * brick.gapX) /
    BREAKOUT_BRICK_COLS;

  let bricks: Brick[] = [];
  let bricksLeft = 0;
  let lives = BREAKOUT_LIVES;
  let level = 1;
  let score = 0;
  let status: GameStatus = 'ready';
  let elapsed = 0;
  let emittedSecond = 0;
  let attached = true;
  let attachTimer = 0;
  let lostLifeThisLevel = false;
  const pressed = new Set<string>();

  const loop = createLoop((dt) => {
    elapsed += dt;
    update(dt);
    if (Math.floor(elapsed) !== emittedSecond) {
      emittedSecond = Math.floor(elapsed);
      hooks.onTime?.(emittedSecond);
    }
    draw();
  });

  function buildBricks(): void {
    bricks = [];
    for (let row = 0; row < BREAKOUT_BRICK_ROWS; row += 1) {
      for (let col = 0; col < BREAKOUT_BRICK_COLS; col += 1) {
        bricks.push({
          x: brick.marginX + col * (brickW + brick.gapX),
          y: brick.top + row * (brick.height + brick.gapY),
          w: brickW,
          h: brick.height,
          row,
          alive: true,
        });
      }
    }
    bricksLeft = bricks.length;
  }

  function setStatus(next: GameStatus): void {
    status = next;
    hooks.onStatus?.(next);
  }

  function attachBall(timer: number): void {
    attached = true;
    attachTimer = timer;
    ball.vx = 0;
    ball.vy = 0;
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 1;
  }

  function launchBall(): void {
    const speed = breakoutBallSpeed(level);
    const angle = 0.32 * (Math.random() < 0.5 ? -1 : 1);
    attached = false;
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 1;
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
  }

  function movePaddle(dt: number): void {
    let dir = 0;
    if (pressed.has('ArrowLeft')) dir -= 1;
    if (pressed.has('ArrowRight')) dir += 1;
    if (dir !== 0) paddle.x += dir * paddleSpeed * dt;
    paddle.x = clamp(paddle.x, wall, width - paddle.w);
  }

  function advanceBall(dt: number): void {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.x - ball.r < wall) {
      ball.x = wall + ball.r;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x + ball.r > width) {
      ball.x = width - ball.r;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y - ball.r < wall) {
      ball.y = wall + ball.r;
      ball.vy = Math.abs(ball.vy);
    }

    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x + ball.r >= paddle.x &&
      ball.x - ball.r <= paddle.x + paddle.w
    ) {
      const speed = breakoutBallSpeed(level);
      const relative = clamp((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), -1, 1);
      const angle = relative * 1.05;
      ball.y = paddle.y - ball.r - 0.5;
      ball.vx = speed * Math.sin(angle);
      ball.vy = -speed * Math.cos(angle);
    }

    for (const target of bricks) {
      if (!target.alive) continue;
      const nearestX = clamp(ball.x, target.x, target.x + target.w);
      const nearestY = clamp(ball.y, target.y, target.y + target.h);
      const dx = ball.x - nearestX;
      const dy = ball.y - nearestY;
      if (dx * dx + dy * dy > ball.r * ball.r) continue;

      target.alive = false;
      bricksLeft -= 1;
      score += breakoutBrickPoints(level);
      hooks.onScore?.(score);

      const overlapLeft = ball.x + ball.r - target.x;
      const overlapRight = target.x + target.w - (ball.x - ball.r);
      const overlapTop = ball.y + ball.r - target.y;
      const overlapBottom = target.y + target.h - (ball.y - ball.r);
      if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) {
        ball.vx = -ball.vx;
      } else {
        ball.vy = -ball.vy;
      }

      if (bricksLeft === 0) {
        if (!lostLifeThisLevel) score += breakoutClearBonus();
        hooks.onScore?.(score);
        if (level >= BREAKOUT_LEVELS) {
          loop.stop();
          setStatus('over');
          return;
        }
        level += 1;
        lostLifeThisLevel = false;
        hooks.onLevel?.(String(level));
        buildBricks();
        attachBall(0.8);
      }
      break;
    }

    if (ball.y - ball.r > height) {
      lives -= 1;
      lostLifeThisLevel = true;
      hooks.onLives?.(Math.max(0, lives));
      if (lives <= 0) {
        loop.stop();
        setStatus('over');
        return;
      }
      attachBall(0.8);
    }
  }

  function update(dt: number): void {
    if (status !== 'playing') return;
    movePaddle(dt);

    if (attached) {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - ball.r - 1;
      attachTimer -= dt;
      if (attachTimer <= 0) launchBall();
      return;
    }

    const distance = Math.hypot(ball.vx, ball.vy) * dt;
    const steps = Math.max(1, Math.ceil(distance / 6));
    for (let i = 0; i < steps; i += 1) {
      if (status !== 'playing') return;
      advanceBall(dt / steps);
    }
  }

  function draw(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = withAlpha(palette.era1970, 0.06);
    ctx.fillRect(0, 0, width, height);

    bricks.forEach((target) => {
      if (!target.alive) return;
      const token = ROW_TOKENS[target.row] ?? 'era1970';
      ctx.fillStyle = withAlpha(palette[token], ROW_ALPHA[target.row] ?? 0.8);
      drawRoundedRect(ctx, target.x, target.y, target.w, target.h, 4);
      ctx.fill();
    });

    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.text;
    drawRoundedRect(ctx, paddle.x, paddle.y, paddle.w, paddle.h, paddle.h / 2);
    ctx.fill();
  }

  function resetState(): void {
    lives = BREAKOUT_LIVES;
    level = 1;
    score = 0;
    elapsed = 0;
    emittedSecond = 0;
    lostLifeThisLevel = false;
    pressed.clear();
    paddle.x = (width - paddle.w) / 2;
    buildBricks();
    attachBall(0.8);
    draw();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (status !== 'playing' || isEditableTarget(event.target)) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
    }
    pressed.add(event.key);
  }

  function onKeyUp(event: KeyboardEvent): void {
    pressed.delete(event.key);
  }

  function onPointerMove(event: PointerEvent): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const logicalX = ((event.clientX - rect.left) / rect.width) * width;
    paddle.x = clamp(logicalX - paddle.w / 2, wall, width - paddle.w);
  }

  function onBlur(): void {
    pressed.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  const stopThemeWatch = watchTheme(() => {
    palette = readPalette();
    draw();
  });

  resetState();
  hooks.onScore?.(0);
  hooks.onLevel?.(String(level));
  hooks.onLives?.(lives);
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
      hooks.onScore?.(0);
      hooks.onLevel?.(String(level));
      hooks.onLives?.(lives);
      hooks.onTime?.(0);
    },
    destroy() {
      loop.stop();
      stopThemeWatch();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
    },
    status() {
      return status;
    },
  };
}
