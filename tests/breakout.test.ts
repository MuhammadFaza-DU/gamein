/**
 * Unit test mesin Breakout — tanpa browser, tanpa DOM.
 *
 * Diadaptasi dari `lab/_test/breakout.test.mjs` (81 assertion) dan
 * `lab/_test/breakout-reduced.mjs` (5 assertion). Isinya dipertahankan apa
 * adanya; yang berubah hanya harness-nya (`ok/eq/near` → `expect`).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEngine, type Ball, type BreakoutEngine, type Brick } from '../src/games/breakout/game';
import { BALL, CHARGE, LEVELS, SCORE, colsFor, cropRows } from '../src/games/breakout/rules';

function setup(w = 900, h = 600): BreakoutEngine {
  const engine = createEngine();
  engine.resize(w, h);
  engine.start();
  return engine;
}

/** Luncurkan lalu paksa keadaan bola supaya test deterministik. */
function withBall(engine: BreakoutEngine, props: Partial<Ball>): Ball {
  const ball = engine.state.balls[0];
  if (!ball) throw new Error('bola tidak ada');
  Object.assign(ball, props);
  engine.state.phase = 'playing';
  return ball;
}

function firstAliveBrick(engine: BreakoutEngine): Brick {
  const brick = engine.state.bricks.find((b) => b.alive);
  if (!brick) throw new Error('tidak ada brick hidup');
  return brick;
}

function firstBall(engine: BreakoutEngine): Ball {
  const ball = engine.state.balls[0];
  if (!ball) throw new Error('bola tidak ada');
  return ball;
}

/**
 * Jalankan timer `levelclear` sampai level baru dimuat.
 *
 * Dipisah jadi fungsi karena TypeScript menyempitkan `state.phase` ke nilai
 * yang terakhir di-assign di blok yang sama, sehingga perbandingan
 * `=== 'levelclear'` di loop akan dianggap mustahil.
 */
function drainLevelClear(engine: BreakoutEngine): void {
  for (let i = 0; i < 40; i += 1) {
    if (engine.state.phase !== 'levelclear') break;
    engine.update(0.05);
  }
}

describe('inisialisasi', () => {
  it('memulai level 1, 3 nyawa, skor 0, fase ready', () => {
    const e = setup();
    const s = e.state;

    expect(s.level).toBe(0);
    expect(s.lives).toBe(3);
    expect(s.score).toBe(0);
    expect(s.phase).toBe('ready');
    expect(s.bricks.length).toBeGreaterThan(0);
    expect(s.balls).toHaveLength(1);
    expect(s.charge).toBe(0);
    expect(s.chargeReady).toBe(false);
  });

  it('menempatkan paddle di tengah bawah dengan lebar memadai', () => {
    const e = setup();
    const p = e.state.paddle;

    expect(Math.abs(p.cx - 450)).toBeLessThan(1);
    expect(p.y).toBeGreaterThan(e.state.fieldH * 0.8);
    expect(p.w).toBeGreaterThan(50);
  });
});

describe('peluncuran', () => {
  it('mengubah fase ke playing dengan kecepatan dan sudut sesuai aturan', () => {
    const e = setup();
    expect(e.launch()).toBe(true);
    expect(e.state.phase).toBe('playing');

    const b = firstBall(e);
    expect(b.vy).toBeLessThan(0);

    const speed = Math.hypot(b.vx, b.vy);
    const expected = BALL.speedRatio * 600 * 1;
    expect(Math.abs(speed - expected)).toBeLessThanOrEqual(1);

    const angle = Math.atan2(b.vx, -b.vy);
    expect(Math.abs(angle)).toBeLessThanOrEqual(BALL.launchSpread + 1e-9);
  });
});

describe('pantulan dinding', () => {
  it('memantul di dinding kiri tanpa menembus', () => {
    const e = setup();
    const b = withBall(e, { x: 6, y: 300, vx: -300, vy: -200, r: 5 });
    e.update(0.016);

    expect(b.vx).toBeGreaterThan(0);
    expect(b.x).toBeGreaterThanOrEqual(b.r - 1e-6);
  });

  it('memantul di dinding atas tanpa menembus', () => {
    const e = setup();
    const b = withBall(e, { x: 450, y: 6, vx: 100, vy: -300, r: 5 });
    e.update(0.016);

    expect(b.vy).toBeGreaterThan(0);
    expect(b.y).toBeGreaterThanOrEqual(b.r - 1e-6);
  });

  it('menaikkan sudut yang nyaris datar', () => {
    const e = setup();
    const b = withBall(e, { x: 400, y: 300, vx: 400, vy: -2, r: 5 });
    e.update(0.016);

    const speed = Math.hypot(b.vx, b.vy);
    expect(Math.abs(b.vy)).toBeGreaterThanOrEqual(speed * BALL.minVerticalRatio - 1e-6);
  });
});

describe('kehilangan bola', () => {
  it('mengurangi nyawa dan memulihkan bola', () => {
    const e = setup();
    const b = withBall(e, { x: 450, y: 700, vx: 0, vy: 400, r: 5 });
    b.dead = true;
    e.update(0.016);

    expect(e.state.lives).toBe(2);
    expect(e.state.phase).toBe('ready');
    expect(e.state.balls).toHaveLength(1);
  });

  it('menghitung fase playing tanpa bola sebagai bola hilang', () => {
    const e = setup();
    e.state.phase = 'playing';
    e.state.balls = [];
    e.update(0.016);

    expect(e.state.lives).toBe(2);
    expect(e.state.balls).toHaveLength(1);
  });

  it('berakhir game over setelah nyawa habis', () => {
    const e = setup();
    for (let i = 0; i < 3; i += 1) {
      e.state.phase = 'playing';
      e.state.balls.forEach((b) => {
        b.dead = true;
      });
      e.update(0.016);
    }

    expect(e.state.lives).toBe(0);
    expect(e.state.phase).toBe('gameover');
  });
});

describe('brick: damage, skor, charge', () => {
  it('mengurangi HP brick, menambah skor, dan memantulkan bola', () => {
    const e = setup();
    const brick = firstAliveBrick(e);
    const hpBefore = brick.hp;
    const scoreBefore = e.state.score;

    withBall(e, {
      x: brick.x + brick.w / 2,
      y: brick.y - 4,
      vx: 0,
      vy: 300,
      r: 5,
    });
    e.update(0.016);

    expect(brick.hp).toBe(hpBefore - 1);
    expect(e.state.score).toBeGreaterThan(scoreBefore);
    expect(firstBall(e).vy).toBeLessThan(0);
  });

  it('tidak menembus brick walau bola sangat cepat (anti-tunneling)', () => {
    const e = setup();
    const target = firstAliveBrick(e);
    for (const brick of e.state.bricks) {
      if (brick !== target) {
        brick.alive = false;
        brick.hp = 0;
      }
    }
    target.hp = 3;
    const hpBefore = target.hp;

    withBall(e, {
      x: target.x + target.w / 2,
      y: target.y + target.h + 120,
      vx: 0,
      vy: -6000,
      r: 5,
    });
    e.update(0.05);

    expect(target.hp).toBeLessThan(hpBefore);
  });

  it('menambah charge saat brick hancur', () => {
    const e = setup();
    const brick = firstAliveBrick(e);
    brick.hp = 1;
    const chargeBefore = e.state.charge;

    withBall(e, { x: brick.x + brick.w / 2, y: brick.y - 4, vx: 0, vy: 300, r: 5 });
    e.update(0.016);

    expect(brick.alive).toBe(false);
    expect(e.state.charge).toBe(chargeBefore + 1);
  });
});

describe('charge & break', () => {
  it('melepas charge saat bola menyentuh paddle', () => {
    const e = setup();
    e.state.charge = CHARGE.max;
    e.state.chargeReady = true;

    const p = e.state.paddle;
    const b = withBall(e, { x: p.cx, y: p.y - 6, vx: 0, vy: 200, r: 5 });
    e.update(0.016);

    expect(b.pierce).toBe(true);
    expect(e.state.charge).toBe(0);
    expect(e.state.chargeReady).toBe(false);
    expect(e.state.stats.breaks).toBe(1);
    expect(b.vy).toBeLessThan(0);
  });

  it('merusak brick tanpa memantul saat tembus', () => {
    const e = setup();
    const brick = firstAliveBrick(e);
    brick.hp = 2;

    const b = withBall(e, {
      x: brick.x + brick.w / 2,
      y: brick.y - 4,
      vx: 200,
      vy: 300,
      r: 5,
      pierce: true,
    });
    const vyBefore = b.vy;
    e.update(0.016);

    expect(brick.hp).toBe(1);
    expect(b.vy).toBe(vyBefore);
  });
});

describe('selesai level', () => {
  it('pindah ke level berikutnya setelah semua brick habis', () => {
    const e = setup();
    for (const brick of e.state.bricks) {
      brick.alive = false;
      brick.hp = 0;
    }
    e.state.phase = 'playing';
    e.update(0.016);

    expect(e.state.phase).toBe('levelclear');
    expect(e.pause()).toBe(true);
    expect(e.resume()).toBe(true);
    expect(e.state.phase).toBe('levelclear');
    expect(e.state.score).toBeGreaterThanOrEqual(SCORE.levelClear * 1);

    drainLevelClear(e);

    expect(e.state.level).toBe(1);
    expect(e.state.bricks.some((b) => b.alive)).toBe(true);
  });

  it('menang di level terakhir dan menambahkan bonus nyawa', () => {
    const e = setup();
    e.loadLevel(LEVELS.length - 1);
    for (const brick of e.state.bricks) {
      brick.alive = false;
      brick.hp = 0;
    }
    e.state.phase = 'playing';
    e.state.lives = 2;
    e.update(0.016);
    drainLevelClear(e);

    expect(e.state.phase).toBe('won');
    expect(e.state.score).toBeGreaterThanOrEqual(SCORE.lifeBonus * 2);
  });
});

describe('paddle: sudut & batas', () => {
  it('mengarahkan bola ke kanan saat tumbukan di sisi kanan, maksimum 60°', () => {
    const e = setup();
    const p = e.state.paddle;

    const b = withBall(e, { x: p.cx + p.w * 0.45, y: p.y - 6, vx: 0, vy: 200, r: 5 });
    e.update(0.016);

    expect(b.vx).toBeGreaterThan(0);

    const angle = Math.atan2(b.vx, -b.vy);
    expect(Math.abs(angle)).toBeLessThanOrEqual(BALL.maxBounceAngle + 1e-9);
  });

  it('tidak keluar dari lapangan saat target ekstrem', () => {
    const e = setup();
    e.setPaddleTarget(-500);
    e.update(0.016);
    expect(e.state.paddle.cx).toBeGreaterThanOrEqual(e.state.paddle.w / 2 - 1e-6);

    e.setPaddleTarget(5000);
    e.update(0.016);
    const p = e.state.paddle;
    expect(p.cx).toBeLessThanOrEqual(e.state.fieldW - p.w / 2 + 1e-6);
  });
});

describe('boost', () => {
  it('melebarkan paddle setelah Wide dan menyempitkannya setelah Narrow', () => {
    const e = setup();
    const baseW = e.state.paddle.w;

    e.state.drops.push({
      x: e.state.paddle.cx,
      y: e.state.paddle.y + 2,
      type: 'wide',
      r: 10,
      t: 0,
    });
    e.state.phase = 'ready';
    e.update(0.016);
    expect(e.state.paddle.w).toBeGreaterThan(baseW);

    e.state.drops.push({
      x: e.state.paddle.cx,
      y: e.state.paddle.y + 2,
      type: 'narrow',
      r: 10,
      t: 0,
    });
    e.update(0.016);
    expect(e.state.paddle.w).toBeLessThan(baseW);
  });

  it('memperlambat bola setelah Slow', () => {
    const e = setup();
    e.state.phase = 'playing';
    const b = firstBall(e);
    Object.assign(b, { x: 450, y: 300, vx: 0, vy: -300, r: 5 });
    const speedBefore = Math.hypot(b.vx, b.vy);

    e.state.drops = [{ x: e.state.paddle.cx, y: e.state.paddle.y, type: 'slow', r: 10, t: 0 }];
    e.update(0.016);

    expect(Math.hypot(b.vx, b.vy)).toBeLessThan(speedBefore);
  });

  it('menambah 2 bola setelah Multi', () => {
    const e = setup();
    e.state.phase = 'playing';
    const before = e.state.balls.length;
    e.state.drops = [{ x: e.state.paddle.cx, y: e.state.paddle.y, type: 'multi', r: 10, t: 0 }];
    e.update(0.016);

    expect(e.state.balls).toHaveLength(before + 2);
  });
});

describe('resize', () => {
  it('berpindah 9 kolom di portrait tanpa menghapus HP brick', () => {
    const e = setup(900, 600);
    const brick = firstAliveBrick(e);
    brick.hp = 1;
    const hpMap = new Map(e.state.bricks.map((b) => [`${b.col},${b.row}`, b.hp]));

    e.resize(600, 900);

    expect(e.state.cols).toBe(9);

    let preserved = 0;
    for (const b of e.state.bricks) {
      const key = `${b.col},${b.row}`;
      if (hpMap.has(key) && hpMap.get(key) === b.hp) preserved += 1;
    }
    expect(preserved).toBeGreaterThan(0);
    expect(e.state.paddle.cx).toBeGreaterThanOrEqual(0);
    expect(e.state.paddle.cx).toBeLessThanOrEqual(e.state.fieldW);

    e.resize(1600, 900);
    expect(e.state.cols).toBe(13);
  });
});

describe('aturan level', () => {
  it('lima level, tiap baris 13 kolom, dan tiap level punya brick', () => {
    expect(LEVELS).toHaveLength(5);
    for (const [index, level] of LEVELS.entries()) {
      expect(level.rows.every((row) => row.length === 13)).toBe(true);
      expect(level.rows.some((row) => /[123]/.test(row))).toBe(true);
      void index;
    }
  });

  it('crop simetris dan kolom adaptif', () => {
    const cropped = cropRows(LEVELS[0].rows, 9);
    expect(cropped[0]).toHaveLength(9);
    expect(colsFor(400, 800)).toBe(9);
    expect(colsFor(900, 600)).toBe(13);
  });

  it('jumlah brick tiap level wajar (30..70)', () => {
    for (const level of LEVELS) {
      const bricks = level.rows.join('').replace(/[^123]/g, '').length;
      expect(bricks).toBeGreaterThanOrEqual(30);
      expect(bricks).toBeLessThanOrEqual(70);
    }
  });
});

describe('tidak ada state yang tertinggal', () => {
  it('mereset boost dan charge saat kehilangan nyawa', () => {
    const e = setup();
    e.launch();
    e.state.charge = CHARGE.max;
    e.state.chargeReady = true;
    e.state.boosts.wide = 5;

    e.state.phase = 'playing';
    e.state.balls = [];
    e.update(0.016);

    expect(e.state.boosts.wide).toBe(0);
    expect(e.state.charge).toBe(0);
    expect(e.state.chargeReady).toBe(false);
  });
});

/* ---------------- Renderer: prefers-reduced-motion ---------------- */

interface StubContext {
  [key: string]: unknown;
}

function makeContext(): StubContext {
  const gradient = { addColorStop() {} };
  return {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    setTransform() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arcTo() {},
    quadraticCurveTo() {},
    rect() {},
    clip() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    drawImage() {},
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
  };
}

function makeCanvas(): HTMLCanvasElement {
  const context = makeContext();
  return {
    width: 800,
    height: 600,
    style: {},
    getContext: () => context,
  } as unknown as HTMLCanvasElement;
}

function stubMotion(reduced: boolean): void {
  vi.stubGlobal('window', {
    devicePixelRatio: 1,
    matchMedia: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  vi.stubGlobal('document', { createElement: () => makeCanvas() });
}

describe('renderer: prefers-reduced-motion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('membatasi partikel saat reduced motion aktif', async () => {
    stubMotion(true);
    const { createRenderer } = await import('../src/games/breakout/render');
    const renderer = createRenderer(makeCanvas());
    renderer.layout(900, 600);

    expect(renderer.reduced).toBe(true);

    renderer.clearParticles();
    renderer.burstAt(100, 100, '#fff', 20, 1);
    expect(renderer.particleCount).toBe(3);

    renderer.clearParticles();
    renderer.burstAt(100, 100, '#fff', 2, 1);
    expect(renderer.particleCount).toBe(2);
  });

  it('mempertahankan jumlah partikel saat motion normal', async () => {
    stubMotion(false);
    const { createRenderer } = await import('../src/games/breakout/render');
    const renderer = createRenderer(makeCanvas());
    renderer.layout(900, 600);

    expect(renderer.reduced).toBe(false);

    renderer.clearParticles();
    renderer.burstAt(100, 100, '#fff', 20, 1);
    expect(renderer.particleCount).toBe(20);
  });
});
