/**
 * Mesin Breakout GameIn — logika murni, tanpa DOM.
 *
 * Dipisah dari render supaya bisa diuji di Node tanpa browser. Semua posisi
 * dalam piksel ruang lapangan; `resize()` menyesuaikan diri.
 *
 * Alur fase: `idle` → `ready` → `playing` → (`levelclear` → `ready` | `gameover`
 * | `won`). `paused` bisa masuk dari `ready` atau `playing`.
 */

import {
  BALL,
  BOOST,
  BRICK,
  CHARGE,
  DROP,
  DROP_WEIGHTS,
  LEVELS,
  LIVES_START,
  PADDLE,
  SCORE,
  TIMED_BOOST_KEYS,
  colsFor,
  cropRows,
  type BoostKey,
  type TimedBoostKey,
} from './rules';

export type Phase = 'idle' | 'ready' | 'playing' | 'paused' | 'levelclear' | 'gameover' | 'won';

export interface Brick {
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  /** Waktu (detik) pukulan terakhir, untuk kilatan di renderer. */
  hitAt: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Pengali kecepatan yang tumbuh tiap pukulan paddle. */
  speedMul: number;
  /** Sedang dalam mode tembus (Charge & Break). */
  pierce: boolean;
  /** Brick yang sudah dihancurkan pada lintasan tembus ini. */
  pierced: Set<Brick>;
  /** Riwayat posisi pendek untuk ekor komet. */
  trail: Array<{ x: number; y: number }>;
  /** Ditandai saat bola jatuh melewati bawah lapangan. */
  dead?: boolean;
}

export interface Drop {
  x: number;
  y: number;
  type: BoostKey;
  r: number;
  /** Usia drop, dipakai animasi. */
  t: number;
}

export interface Paddle {
  /** Titik tengah paddle. */
  cx: number;
  w: number;
  h: number;
  y: number;
  /** Sasaran posisi; paddle menyusul dengan lerp. */
  target: number;
  vx: number;
}

export type TimedBoosts = Record<TimedBoostKey, number>;

export interface GameState {
  phase: Phase;
  /** 0-based. */
  level: number;
  lives: number;
  score: number;
  combo: number;
  charge: number;
  chargeReady: boolean;
  balls: Ball[];
  bricks: Brick[];
  drops: Drop[];
  boosts: TimedBoosts;
  paddle: Paddle;
  fieldW: number;
  fieldH: number;
  cols: number;
  /** Detik bermain (tidak bertambah saat jeda). */
  time: number;
  /** Intensitas guncangan layar 0..1, meluruh sendiri. */
  shake: number;
  /** Intensitas kilatan 0..1 saat Break aktif. */
  flash: number;
  clearTimer: number;
  events: GameEvent[];
  stats: { bricksBroken: number; breaks: number; dropsCaught: number };
  /** Fase sebelum jeda, supaya resume mengembalikan ready/playing. */
  pausedFrom?: Phase;
}

export type GameEvent =
  | { type: 'launch' }
  | { type: 'wall'; x: number; y: number }
  | { type: 'brickHit'; x: number; y: number; hp: number; gain: number }
  | { type: 'brickBreak'; x: number; y: number; w: number; h: number; hp: number; gain: number }
  | { type: 'paddle'; x: number; hit: number }
  | { type: 'chargeFull' }
  | { type: 'break' }
  | { type: 'breakEnd' }
  | { type: 'boost'; boost: BoostKey }
  | { type: 'boostEnd'; boost: TimedBoostKey }
  | { type: 'ballLost' }
  | { type: 'lifeLost'; lives: number }
  | { type: 'levelClear'; level: number }
  | { type: 'levelStart'; level: number }
  | { type: 'gameover'; score: number }
  | { type: 'won'; score: number };

export interface BreakoutEngine {
  state: GameState;
  start(): GameState;
  /** Kembali ke keadaan sebelum ronde dimulai (arena terisi, tanpa bola). */
  reset(): GameState;
  prepare(): GameState;
  launch(): boolean;
  update(dt: number): GameEvent[];
  resize(w: number, h: number): GameState;
  setPaddleTarget(x: number): void;
  movePaddleBy(dx: number): void;
  pause(): boolean;
  resume(): boolean;
  remainingHp(): number;
  ballRadius(): number;
  /** Muat level tertentu. Dipakai test; gameplay memakai `update`. */
  loadLevel(index: number): void;
}

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const rand = (a: number, b: number): number => a + Math.random() * (b - a);

/** Titik terdekat pada persegi dari sebuah titik. */
function closestOnRect(
  px: number,
  py: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): { x: number; y: number } {
  return {
    x: clamp(px, rx, rx + rw),
    y: clamp(py, ry, ry + rh),
  };
}

export function createEngine(): BreakoutEngine {
  const state: GameState = {
    phase: 'idle',
    level: 0,
    lives: LIVES_START,
    score: 0,
    combo: 0,
    charge: 0,
    chargeReady: false,
    balls: [],
    bricks: [],
    drops: [],
    boosts: { wide: 0, slow: 0, narrow: 0 },
    paddle: { cx: 0, w: 0, h: 0, y: 0, target: 0, vx: 0 },
    fieldW: 0,
    fieldH: 0,
    cols: 13,
    time: 0,
    shake: 0,
    flash: 0,
    clearTimer: 0,
    events: [],
    stats: { bricksBroken: 0, breaks: 0, dropsCaught: 0 },
  };

  /* ---------------- Geometri ---------------- */

  function ballRadius(): number {
    return clamp(state.fieldW * BALL.radiusRatio, BALL.minRadius, BALL.maxRadius);
  }

  function levelMul(): number {
    return 1 + state.level * BALL.levelScale;
  }

  function paddleBaseW(): number {
    return state.fieldW * PADDLE.widthRatio;
  }

  function slowMul(): number {
    return state.boosts.slow > 0 ? (BOOST.slow.speedMul ?? 1) : 1;
  }

  function paddleWidth(): number {
    let w = paddleBaseW();
    if (state.boosts.wide > 0) w *= BOOST.wide.widthMul ?? 1;
    if (state.boosts.narrow > 0) w *= BOOST.narrow.widthMul ?? 1;
    return clamp(w, state.fieldW * PADDLE.minWidthRatio, state.fieldW * PADDLE.maxWidthRatio);
  }

  function layoutPaddle(): void {
    const p = state.paddle;
    p.w = paddleWidth();
    // Tinggi dari tinggi lapangan, tapi dibatasi rasio supaya di portrait
    // (lapangan sangat jangkung) paddle tidak jadi pita raksasa.
    p.h = Math.max(
      PADDLE.minHeight,
      Math.min(state.fieldH * PADDLE.heightRatio, state.fieldW * PADDLE.maxHeightRatio),
    );
    p.y = state.fieldH * PADDLE.yRatio;
    p.cx = clamp(p.cx || state.fieldW / 2, p.w / 2, state.fieldW - p.w / 2);
    if (!p.target) p.target = p.cx;
    p.target = clamp(p.target, p.w / 2, state.fieldW - p.w / 2);
  }

  function brickGeom(): { gap: number; marginX: number; w: number; h: number; top: number } {
    const W = state.fieldW;
    const gap = Math.max(2, W * BRICK.gapRatio);
    const marginX = W * BRICK.marginXRatio;
    const w = (W - marginX * 2 - gap * (state.cols - 1)) / state.cols;
    const h = w * BRICK.heightRatio;
    return { gap, marginX, w, h, top: state.fieldH * BRICK.topRatio };
  }

  /** Posisi & ukuran brick diturunkan dari grid — jadi resize tidak merusak HP. */
  function layoutBricks(): void {
    const g = brickGeom();
    for (const b of state.bricks) {
      b.x = g.marginX + b.col * (g.w + g.gap);
      b.y = g.top + b.row * (g.h + g.gap);
      b.w = g.w;
      b.h = g.h;
    }
  }

  /* ---------------- Level ---------------- */

  function loadLevel(index: number): void {
    state.level = index;
    const def = LEVELS[index];
    state.cols = colsFor(state.fieldW || 800, state.fieldH || 600);
    const rows = def ? cropRows(def.rows, state.cols) : [];

    state.bricks = [];
    rows.forEach((row, r) => {
      for (let c = 0; c < state.cols; c += 1) {
        const ch = row[c];
        if (!ch || ch === '.') continue;
        const hp = Number(ch);
        if (!hp) continue;
        state.bricks.push({
          col: c,
          row: r,
          hp,
          maxHp: hp,
          x: 0,
          y: 0,
          w: 0,
          h: 0,
          alive: true,
          hitAt: -999,
        });
      }
    });

    layoutBricks();
    state.drops = [];
    state.boosts = { wide: 0, slow: 0, narrow: 0 };
    state.charge = 0;
    state.chargeReady = false;
    state.combo = 0;
    state.clearTimer = 0;
    layoutPaddle();
    resetBall();
  }

  function resetBall(): void {
    const p = state.paddle;
    state.balls = [
      {
        x: p.cx,
        y: p.y - ballRadius() - 2,
        vx: 0,
        vy: 0,
        r: ballRadius(),
        speedMul: levelMul(),
        pierce: false,
        pierced: new Set<Brick>(),
        trail: [],
      },
    ];
    state.phase = 'ready';
  }

  /* ---------------- Siklus permainan ---------------- */

  function start(): GameState {
    state.lives = LIVES_START;
    state.score = 0;
    state.combo = 0;
    state.time = 0;
    state.shake = 0;
    state.flash = 0;
    state.stats = { bricksBroken: 0, breaks: 0, dropsCaught: 0 };
    state.events.length = 0;
    state.pausedFrom = undefined;
    loadLevel(0);
    return state;
  }

  /**
   * Kembalikan ke keadaan sebelum ronde dimulai: level 1 terisi, tanpa bola,
   * fase `idle`. Dipakai tombol Ulang supaya arena langsung terlihat lagi
   * tanpa langsung berjalan.
   */
  function reset(): GameState {
    state.lives = LIVES_START;
    state.score = 0;
    state.combo = 0;
    state.time = 0;
    state.shake = 0;
    state.flash = 0;
    state.stats = { bricksBroken: 0, breaks: 0, dropsCaught: 0 };
    state.events.length = 0;
    state.pausedFrom = undefined;
    loadLevel(0);
    state.balls = [];
    state.phase = 'idle';
    return state;
  }

  /**
   * Siapkan level pertama tanpa memulai ronde.
   *
   * Tanpa ini, sebelum pemain menekan Main, `state.bricks` kosong dan arena
   * tampak seperti gambar yang gagal dimuat. Level dimuat saat resize juga,
   * jadi `cols` sudah benar sebelum ronde pertama.
   */
  function prepare(): GameState {
    if (state.bricks.length === 0) {
      state.lives = LIVES_START;
      loadLevel(0);
      state.phase = 'idle';
    }
    return state;
  }

  function launch(): boolean {
    if (state.phase !== 'ready') return false;
    const b = state.balls[0];
    if (!b) return false;
    const speed = BALL.speedRatio * state.fieldH * b.speedMul;
    const angle = -Math.PI / 2 + rand(-BALL.launchSpread, BALL.launchSpread);
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
    state.phase = 'playing';
    emit({ type: 'launch' });
    return true;
  }

  function emit(ev: GameEvent): void {
    state.events.push(ev);
  }

  /* ---------------- Tabrakan ---------------- */

  /**
   * Jaga sudut bola di dalam pita yang sehat.
   *
   * Versi pertama hanya membatasi sudut terlalu DATAR (|vy| minimal). Itu tidak
   * cukup: bola bisa berjalan nyaris lurus VERTIKAL, lalu memantul di kolom
   * yang sudah kosong selamanya — bot hanya menghancurkan 5 brick dalam 34
   * detik. Sekarang kedua ekstrem dibatasi, jadi bola selalu bergeser kolom.
   */
  function guardAngle(b: Ball): void {
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 1e-6) return;

    const tMin = Math.asin(BALL.minHorizontalRatio);
    const tMax = Math.acos(BALL.minVerticalRatio);
    const theta = Math.atan2(Math.abs(b.vx), Math.abs(b.vy));

    if (theta >= tMin && theta <= tMax) return;

    const fixed = clamp(theta, tMin, tMax);
    const sx = b.vx < 0 ? -1 : 1;
    const sy = b.vy < 0 ? -1 : 1;
    b.vx = sx * Math.sin(fixed) * speed;
    b.vy = sy * Math.cos(fixed) * speed;
  }

  function collideWalls(b: Ball): void {
    const W = state.fieldW;
    const H = state.fieldH;
    let bounced = false;

    if (b.x - b.r < 0) {
      b.x = b.r;
      b.vx = Math.abs(b.vx);
      bounced = true;
    } else if (b.x + b.r > W) {
      b.x = W - b.r;
      b.vx = -Math.abs(b.vx);
      bounced = true;
    }

    if (b.y - b.r < 0) {
      b.y = b.r;
      b.vy = Math.abs(b.vy);
      bounced = true;
    }

    if (bounced) {
      guardAngle(b);
      emit({ type: 'wall', x: b.x, y: b.y });
    }

    if (b.y - b.r > H + b.r * 2) {
      b.dead = true;
    }
  }

  function damageBrick(brick: Brick): void {
    brick.hp -= 1;
    brick.hitAt = state.time;
    state.combo += 1;
    const mult = Math.min(SCORE.comboMax, 1 + state.combo * SCORE.comboStep);
    const gain = Math.round(SCORE.brick * mult);
    state.score += gain;

    if (brick.hp <= 0) {
      brick.alive = false;
      brick.hp = 0;
      state.stats.bricksBroken += 1;
      state.charge = Math.min(CHARGE.max, state.charge + 1);
      if (state.charge >= CHARGE.max && !state.chargeReady) {
        state.chargeReady = true;
        emit({ type: 'chargeFull' });
      }
      emit({
        type: 'brickBreak',
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h / 2,
        w: brick.w,
        h: brick.h,
        hp: brick.maxHp,
        gain,
      });
      maybeDrop(brick);
    } else {
      emit({
        type: 'brickHit',
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h / 2,
        hp: brick.hp,
        gain,
      });
    }
  }

  function collideBricks(b: Ball): void {
    for (const brick of state.bricks) {
      if (!brick.alive) continue;

      const near = closestOnRect(b.x, b.y, brick.x, brick.y, brick.w, brick.h);
      const dx = b.x - near.x;
      const dy = b.y - near.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > b.r * b.r) continue;

      if (b.pierce) {
        // Bola tembus: rusak tiap brick SEKALI per lintasan, tanpa memantul.
        // Tanpa penanda ini, sub-step berikutnya masih di dalam brick yang sama
        // dan HP-nya terkuras berulang dalam satu lewatan.
        if (!b.pierced.has(brick)) {
          b.pierced.add(brick);
          damageBrick(brick);
        }
        continue;
      }

      // Normal tumbukan.
      let nx: number;
      let ny: number;
      let pen: number;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        nx = dx / d;
        ny = dy / d;
        pen = b.r - d;
      } else {
        // Pusat bola di dalam brick: dorong keluar lewat sumbu tersempit.
        const left = b.x - brick.x;
        const right = brick.x + brick.w - b.x;
        const top = b.y - brick.y;
        const bottom = brick.y + brick.h - b.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) {
          nx = -1;
          ny = 0;
          pen = left + b.r;
        } else if (m === right) {
          nx = 1;
          ny = 0;
          pen = right + b.r;
        } else if (m === top) {
          nx = 0;
          ny = -1;
          pen = top + b.r;
        } else {
          nx = 0;
          ny = 1;
          pen = bottom + b.r;
        }
      }

      b.x += nx * pen;
      b.y += ny * pen;

      const dot = b.vx * nx + b.vy * ny;
      b.vx -= 2 * dot * nx;
      b.vy -= 2 * dot * ny;
      guardAngle(b);

      damageBrick(brick);
      break; // satu brick per sub-step supaya pantulan tidak berlipat
    }
  }

  function collidePaddle(b: Ball): void {
    const p = state.paddle;
    if (b.vy <= 0) return;

    const left = p.cx - p.w / 2;
    const near = closestOnRect(b.x, b.y, left, p.y, p.w, p.h);
    const dx = b.x - near.x;
    const dy = b.y - near.y;
    if (dx * dx + dy * dy > b.r * b.r) return;

    // Sudut dari posisi tumbukan (Neon Drift: hit × π/3).
    const hit = clamp((b.x - p.cx) / (p.w / 2), -1, 1);
    const angle = hit * BALL.maxBounceAngle;

    b.speedMul = Math.min(levelMul() * BALL.maxHitScale, b.speedMul * (1 + BALL.hitScale));
    const speed = BALL.speedRatio * state.fieldH * b.speedMul * slowMul();

    b.y = p.y - b.r - 0.5;
    b.vx = Math.sin(angle) * speed;
    b.vy = -Math.cos(angle) * speed;
    // Pukulan tepat di tengah menghasilkan bola vertikal → kunci di kolom
    // kosong. guardAngle mendorongnya keluar dari sumbu vertikal.
    guardAngle(b);

    state.combo = 0;

    if (b.pierce) {
      b.pierce = false;
      b.pierced.clear();
      emit({ type: 'breakEnd' });
    }

    if (state.chargeReady) {
      activateBreak();
    }

    emit({ type: 'paddle', x: b.x, hit });
  }

  /** Charge & Break: bola menyala, menembus brick selama satu perjalanan. */
  function activateBreak(): void {
    state.chargeReady = false;
    state.charge = 0;
    state.stats.breaks += 1;
    for (const b of state.balls) {
      b.pierce = true;
      b.pierced = new Set<Brick>();
    }
    state.flash = 1;
    emit({ type: 'break' });
  }

  /* ---------------- Drop & boost ---------------- */

  function maybeDrop(brick: Brick): void {
    if (Math.random() > DROP.chance) return;
    let roll = Math.random();
    let picked: BoostKey = 'wide';
    for (const [key, weight] of DROP_WEIGHTS) {
      if (roll < weight) {
        picked = key;
        break;
      }
      roll -= weight;
    }
    state.drops.push({
      x: brick.x + brick.w / 2,
      y: brick.y + brick.h / 2,
      type: picked,
      r: Math.max(7, state.fieldW * DROP.sizeRatio),
      t: 0,
    });
  }

  function updateDrops(dt: number): void {
    const p = state.paddle;
    const fall = DROP.fallRatio * state.fieldH;
    const left = p.cx - p.w / 2;
    const right = p.cx + p.w / 2;

    for (let i = state.drops.length - 1; i >= 0; i -= 1) {
      const d = state.drops[i];
      d.y += fall * dt;
      d.t += dt;

      const withinX = d.x > left - d.r * DROP.catchPadRatio && d.x < right + d.r * DROP.catchPadRatio;
      const withinY = d.y + d.r > p.y && d.y - d.r < p.y + p.h;

      if (withinX && withinY) {
        applyBoost(d.type);
        state.drops.splice(i, 1);
        state.stats.dropsCaught += 1;
        state.score += SCORE.drop;
        continue;
      }

      if (d.y - d.r > state.fieldH) state.drops.splice(i, 1);
    }
  }

  function applyBoost(type: BoostKey): void {
    if (type === 'multi') {
      const source = state.balls[0];
      if (source) {
        const extra = BOOST.multi.extra ?? 0;
        for (let k = 0; k < extra; k += 1) {
          const speed = BALL.speedRatio * state.fieldH * source.speedMul * slowMul();
          const spread = 0.42 + k * 0.28;
          state.balls.push({
            x: source.x,
            y: source.y,
            vx: Math.sin(spread) * speed * (k % 2 ? -1 : 1),
            vy: -Math.cos(spread) * speed,
            r: ballRadius(),
            speedMul: source.speedMul,
            pierce: source.pierce,
            pierced: new Set<Brick>(),
            trail: [],
          });
        }
      }
    } else if (type === 'wide') {
      state.boosts.wide = BOOST.wide.dur;
      state.boosts.narrow = 0;
    } else if (type === 'slow') {
      state.boosts.slow = BOOST.slow.dur;
      rescaleBalls();
    } else {
      state.boosts.narrow = BOOST.narrow.dur;
      state.boosts.wide = 0;
    }
    layoutPaddle();
    emit({ type: 'boost', boost: type });
  }

  /** Ubah magnitudo kecepatan bola mengikuti efek Slow tanpa mengubah arah. */
  function rescaleBalls(): void {
    const mul = slowMul();
    for (const b of state.balls) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < 1e-6) continue;
      const target = BALL.speedRatio * state.fieldH * b.speedMul * mul;
      const k = target / speed;
      b.vx *= k;
      b.vy *= k;
    }
  }

  /* ---------------- Langkah fisika ---------------- */

  function stepBall(b: Ball, dt: number): void {
    // Guard sudut dijalankan tiap langkah, bukan hanya setelah pantul dinding:
    // pantulan brick bisa menghasilkan lintasan nyaris horizontal yang membuat
    // ronde tidak pernah selesai.
    guardAngle(b);

    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 1e-6) return;

    const travel = speed * dt;
    const stepLen = Math.max(3, b.r * 0.7);
    const steps = Math.min(BALL.maxSubSteps, Math.max(1, Math.ceil(travel / stepLen)));
    const h = dt / steps;

    for (let s = 0; s < steps; s += 1) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      collideWalls(b);
      if (b.dead) return;
      collideBricks(b);
      collidePaddle(b);
    }

    // Jejak: simpan posisi terakhir untuk efek trail.
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 10) b.trail.shift();
  }

  function updatePaddle(dt: number): void {
    const p = state.paddle;
    const maxSpeed = state.fieldW * PADDLE.maxSpeedRatio;
    const before = p.cx;
    const k = Math.min(1, dt * PADDLE.followLerp);
    p.cx += (p.target - p.cx) * k;

    const moved = p.cx - before;
    const maxStep = maxSpeed * dt;
    if (Math.abs(moved) > maxStep) p.cx = before + Math.sign(moved) * maxStep;

    p.cx = clamp(p.cx, p.w / 2, state.fieldW - p.w / 2);
    p.vx = dt > 0 ? (p.cx - before) / dt : 0;
  }

  function update(dt: number): GameEvent[] {
    state.events.length = 0;
    if (state.phase === 'paused' || state.phase === 'idle') return state.events;

    const clamped = Math.min(BALL.dtClamp, Math.max(0, dt));
    // Waktu ronde berjalan sejak pemain menekan Main, termasuk saat bola masih
    // menempel di paddle. Fase `paused` dan `idle` sudah keluar lebih awal di
    // atas, jadi tidak ada keadaan yang ikut terhitung padahal tidak dimainkan.
    state.time += clamped;
    state.shake = Math.max(0, state.shake - clamped * 3.4);
    state.flash = Math.max(0, state.flash - clamped * 2.6);

    for (const key of TIMED_BOOST_KEYS) {
      if (state.boosts[key] > 0) {
        state.boosts[key] = Math.max(0, state.boosts[key] - clamped);
        if (state.boosts[key] === 0) {
          layoutPaddle();
          if (key === 'slow') rescaleBalls();
          emit({ type: 'boostEnd', boost: key });
        }
      }
    }

    updatePaddle(clamped);

    if (state.phase === 'ready') {
      const b = state.balls[0];
      if (b) {
        b.x = state.paddle.cx;
        b.y = state.paddle.y - b.r - 2;
      }
      updateDrops(clamped);
      return state.events;
    }

    if (state.phase === 'levelclear') {
      state.clearTimer -= clamped;
      if (state.clearTimer <= 0) {
        if (state.level + 1 < LEVELS.length) {
          loadLevel(state.level + 1);
          emit({ type: 'levelStart', level: state.level });
        } else {
          state.score += state.lives * SCORE.lifeBonus;
          state.phase = 'won';
          emit({ type: 'won', score: state.score });
        }
      }
      return state.events;
    }

    if (state.phase !== 'playing') return state.events;

    updateDrops(clamped);

    for (const b of state.balls) {
      if (b.dead) continue;
      stepBall(b, clamped);
    }

    // Buang bola yang jatuh.
    const beforeCount = state.balls.length;
    const alive = state.balls.filter((b) => !b.dead);
    if (alive.length !== beforeCount) {
      state.balls = alive;
      emit({ type: 'ballLost' });
    }

    // Invariant: tidak boleh ada fase 'playing' tanpa bola. Ini juga menangkap
    // kasus array bola dikosongkan dari luar (mis. kode integrasi).
    if (state.phase === 'playing' && state.balls.length === 0) {
      loseLife();
      return state.events;
    }

    if (state.phase === 'playing' && state.bricks.every((b) => !b.alive)) {
      state.phase = 'levelclear';
      state.clearTimer = 1.15;
      state.score += SCORE.levelClear * (state.level + 1);
      emit({ type: 'levelClear', level: state.level });
    }

    return state.events;
  }

  function loseLife(): void {
    state.lives -= 1;
    state.combo = 0;
    state.charge = 0;
    state.chargeReady = false;
    state.boosts = { wide: 0, slow: 0, narrow: 0 };
    state.drops = [];
    layoutPaddle();
    if (state.lives <= 0) {
      state.phase = 'gameover';
      emit({ type: 'gameover', score: state.score });
    } else {
      resetBall();
      emit({ type: 'lifeLost', lives: state.lives });
    }
  }

  /* ---------------- Ukuran & input ---------------- */

  /**
   * Bangun ulang brick untuk jumlah kolom baru TANPA mereset bola/drop.
   * Memanggil `loadLevel` di sini akan menghapus bola yang sedang terbang,
   * jadi progres dipetakan lewat kunci `col,row`.
   */
  function rebuildBricks(newCols: number): void {
    const prev = new Map(state.bricks.map((b) => [`${b.col},${b.row}`, b]));
    const def = LEVELS[state.level];
    const rows = def ? cropRows(def.rows, newCols) : [];
    const next: Brick[] = [];

    rows.forEach((row, r) => {
      for (let c = 0; c < newCols; c += 1) {
        const ch = row[c];
        if (!ch || ch === '.') continue;
        const hp = Number(ch);
        if (!hp) continue;
        const old = prev.get(`${c},${r}`);
        next.push({
          col: c,
          row: r,
          hp: old ? old.hp : hp,
          maxHp: hp,
          x: 0,
          y: 0,
          w: 0,
          h: 0,
          alive: old ? old.alive : true,
          hitAt: old ? old.hitAt : -999,
        });
      }
    });

    state.cols = newCols;
    state.bricks = next;
    layoutBricks();
  }

  function resize(w: number, h: number): GameState {
    const ow = state.fieldW || w;
    const oh = state.fieldH || h;
    // cx = 0 berarti belum pernah diposisikan; mulai dari tengah.
    const cxRatio = state.paddle.cx > 0 && ow > 0 ? state.paddle.cx / ow : 0.5;

    state.fieldW = Math.max(1, w);
    state.fieldH = Math.max(1, h);

    const newCols = colsFor(state.fieldW, state.fieldH);

    // Sebelum ronde pertama, brick belum dimuat: muat sekarang supaya arena
    // tidak tampak kosong dan jumlah kolom langsung benar.
    if (state.bricks.length === 0) {
      state.cols = newCols;
      loadLevel(state.level);
      state.phase = 'idle';
      state.balls = [];
      layoutPaddle();
      state.paddle.cx = state.fieldW / 2;
      state.paddle.target = state.paddle.cx;
      return state;
    }

    if (newCols !== state.cols) {
      rebuildBricks(newCols);
    } else {
      layoutBricks();
    }

    layoutPaddle();
    const p = state.paddle;
    p.cx = clamp(cxRatio * state.fieldW, p.w / 2, state.fieldW - p.w / 2);
    p.target = p.cx;

    for (const b of state.balls) {
      b.x = clamp((b.x / ow) * state.fieldW, b.r, state.fieldW - b.r);
      b.y = clamp((b.y / oh) * state.fieldH, b.r, state.fieldH);
      b.r = ballRadius();
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1e-6) {
        const target = BALL.speedRatio * state.fieldH * b.speedMul * slowMul();
        b.vx *= target / speed;
        b.vy *= target / speed;
      }
      b.trail = [];
    }

    for (const d of state.drops) {
      d.x = (d.x / ow) * state.fieldW;
      d.y = (d.y / oh) * state.fieldH;
      d.r = Math.max(7, state.fieldW * DROP.sizeRatio);
    }

    return state;
  }

  function setPaddleTarget(x: number): void {
    state.paddle.target = clamp(x, state.paddle.w / 2, state.fieldW - state.paddle.w / 2);
  }

  function movePaddleBy(dx: number): void {
    setPaddleTarget(state.paddle.target + dx);
  }

  function pause(): boolean {
    if (state.phase === 'playing' || state.phase === 'ready' || state.phase === 'levelclear') {
      state.pausedFrom = state.phase;
      state.phase = 'paused';
      return true;
    }
    return false;
  }

  function resume(): boolean {
    if (state.phase === 'paused') {
      state.phase = state.pausedFrom ?? 'playing';
      state.pausedFrom = undefined;
      return true;
    }
    return false;
  }

  /** Sisa HP seluruh brick — dipakai test & diagnostik. */
  function remainingHp(): number {
    return state.bricks.reduce((sum, b) => sum + (b.alive ? b.hp : 0), 0);
  }

  return {
    state,
    start,
    reset,
    prepare,
    launch,
    update,
    resize,
    setPaddleTarget,
    movePaddleBy,
    pause,
    resume,
    remainingHp,
    ballRadius,
    loadLevel,
  };
}
