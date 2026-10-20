import {
  COMBO_BONUS,
  COMBO_EVERY,
  COLS,
  DIRS,
  FOOD_COUNT,
  MIN_LENGTH,
  ROWS,
  START_LENGTH,
  INPUT_BUFFER,
  isOpposite,
  pickFoodType,
  stepMsFor,
  type Dir,
  type DirName,
  type FoodKind,
  type FoodType,
  type Random,
} from './rules';

export type Phase = 'idle' | 'playing' | 'paused' | 'over' | 'won';
export type DeadReason = 'wall' | 'self' | null;

export interface Cell {
  x: number;
  y: number;
}

export interface Food {
  x: number;
  y: number;
  kind: FoodKind;
  grow: number;
  score: number;
  ttl: number;
  bornAt: number;
  wobble: number;
  moveAt: number;
}

export interface GameState {
  cols: number;
  rows: number;
  phase: Phase;
  /** Kepala di indeks 0. */
  cells: Cell[];
  /** Posisi langkah sebelumnya, untuk interpolasi gerak. */
  prev: Cell[];
  dir: Dir;
  /** Antrean belokan yang belum dipakai. */
  queue: Dir[];
  grow: number;
  foods: Food[];
  score: number;
  eaten: number;
  elapsed: number;
  stepMs: number;
  accumulator: number;
  deadReason: DeadReason;
  blinkAt: number;
  tongueAt: number;
  /** Progres animasi dalam langkah berjalan, 0..1. */
  progress: number;
}

export type GameEvent =
  | { type: 'eat'; gain: number }
  | { type: 'die'; reason: DeadReason }
  | { type: 'win' };

export interface GameOptions {
  cols?: number;
  rows?: number;
}

export interface SnakeGame {
  state: GameState;
  start(now?: number): GameState;
  update(dt: number, now: number): GameEvent[];
  turn(name: DirName): boolean;
  pause(): boolean;
  resume(): boolean;
  reset(): void;
  setGrid(cols: number, rows: number): boolean;
  stepProgress(): number;
}

/**
 * Mesin permainan murni: tidak menyentuh DOM, canvas, atau audio.
 * `cols`/`rows` bisa berubah (rotasi layar) tanpa membuat instance baru.
 */
export function createGame(rnd: Random = Math.random, options: GameOptions = {}): SnakeGame {
  const state: GameState = {
    cols: options.cols ?? COLS,
    rows: options.rows ?? ROWS,
    phase: 'idle',
    cells: [],
    prev: [],
    dir: DIRS.right,
    queue: [],
    grow: 0,
    foods: [],
    score: 0,
    eaten: 0,
    elapsed: 0,
    stepMs: stepMsFor(0),
    accumulator: 0,
    deadReason: null,
    blinkAt: 0,
    tongueAt: 0,
    progress: 1,
  };

  function mirror(cell: Cell): Cell {
    return { x: cell.x, y: cell.y };
  }

  /**
   * Rotasi papan: grid 21x15 dan 15x21 punya jumlah sel sama, jadi menukar
   * koordinat adalah pemetaan satu-satu. Ronde berjalan tetap utuh — tidak
   * perlu mengulang permainan hanya karena layar diputar.
   */
  function transpose(): void {
    for (const cell of state.cells) {
      const x = cell.x;
      cell.x = cell.y;
      cell.y = x;
    }
    for (const cell of state.prev) {
      const x = cell.x;
      cell.x = cell.y;
      cell.y = x;
    }
    for (const food of state.foods) {
      const x = food.x;
      food.x = food.y;
      food.y = x;
    }
    state.dir = { x: state.dir.y, y: state.dir.x };
    state.queue = state.queue.map((dir) => ({ x: dir.y, y: dir.x }));
  }

  function setGrid(cols: number, rows: number): boolean {
    if (cols === state.cols && rows === state.rows) return false;

    const hasPieces = state.cells.length > 0 || state.foods.length > 0;
    if (cols === state.rows && rows === state.cols && hasPieces) {
      transpose();
    } else if (state.phase === 'playing' || state.phase === 'paused') {
      // Ukuran yang bukan pertukaran tepat tidak bisa dipetakan ke papan baru.
      reset();
    }

    state.cols = cols;
    state.rows = rows;
    return true;
  }

  function reset(): void {
    state.phase = 'idle';
    state.cells = [];
    state.prev = [];
    state.dir = DIRS.right;
    state.queue = [];
    state.grow = 0;
    state.foods = [];
    state.score = 0;
    state.eaten = 0;
    state.elapsed = 0;
    state.stepMs = stepMsFor(0);
    state.accumulator = 0;
    state.deadReason = null;
    state.blinkAt = 0;
    state.tongueAt = 0;
    state.progress = 1;
  }

  function start(now = 0): GameState {
    reset();
    const midY = Math.floor(state.rows / 2);
    const startX = Math.floor(state.cols / 2) - 1;

    for (let i = 0; i < START_LENGTH; i += 1) {
      state.cells.push({ x: startX - i, y: midY });
    }
    state.prev = state.cells.map(mirror);

    state.phase = 'playing';
    state.blinkAt = now + 1500 + rnd() * 2500;
    state.tongueAt = now + 2500 + rnd() * 3000;

    for (let i = 0; i < FOOD_COUNT; i += 1) spawnFood(now, i === 0 ? 'apple' : null);
    return state;
  }

  function occupied(x: number, y: number): boolean {
    for (const cell of state.cells) if (cell.x === x && cell.y === y) return true;
    for (const food of state.foods) if (food.x === x && food.y === y) return true;
    return false;
  }

  function freeCell(): Cell | null {
    for (let i = 0; i < 200; i += 1) {
      const x = Math.floor(rnd() * state.cols);
      const y = Math.floor(rnd() * state.rows);
      if (!occupied(x, y)) return { x, y };
    }
    for (let y = 0; y < state.rows; y += 1) {
      for (let x = 0; x < state.cols; x += 1) {
        if (!occupied(x, y)) return { x, y };
      }
    }
    return null;
  }

  function spawnFood(now: number, force: FoodKind | FoodType | null): Food | null {
    const cell = freeCell();
    if (!cell) return null;

    const type: FoodType =
      typeof force === 'string'
        ? { kind: force, weight: 0, grow: 1, score: 10, ttl: 0, label: force }
        : (force ?? pickFoodType(rnd));

    const food: Food = {
      x: cell.x,
      y: cell.y,
      kind: type.kind,
      grow: type.grow,
      score: type.score,
      ttl: type.ttl || 0,
      bornAt: now,
      wobble: rnd() * Math.PI * 2,
      moveAt: type.kind === 'moving' ? now + 420 : 0,
    };
    state.foods.push(food);
    return food;
  }

  /** Antre belokan; mengembalikan true kalau diterima. */
  function turn(name: DirName): boolean {
    if (state.phase !== 'playing') return false;
    const next = DIRS[name];
    if (!next) return false;

    const last = state.queue.length > 0 ? state.queue[state.queue.length - 1] : state.dir;
    if (isOpposite(next, last)) return false;
    if (next.x === last.x && next.y === last.y) return false;
    if (state.queue.length >= INPUT_BUFFER) return false;

    state.queue.push(next);
    return true;
  }

  /** Ekor yang akan pergi pada langkah ini tidak dihitung sebagai tabrakan. */
  function cellsToCheck(): number {
    return state.grow > 0 ? state.cells.length : state.cells.length - 1;
  }

  function step(now: number): 'ok' | 'over' | 'won' {
    if (state.queue.length > 0) {
      const queued = state.queue.shift();
      if (queued) state.dir = queued;
    }

    const head = state.cells[0];
    const next: Cell = { x: head.x + state.dir.x, y: head.y + state.dir.y };

    if (next.x < 0 || next.y < 0 || next.x >= state.cols || next.y >= state.rows) {
      state.deadReason = 'wall';
      state.phase = 'over';
      return 'over';
    }

    const limit = cellsToCheck();
    for (let i = 0; i < limit; i += 1) {
      if (state.cells[i].x === next.x && state.cells[i].y === next.y) {
        state.deadReason = 'self';
        state.phase = 'over';
        return 'over';
      }
    }

    state.prev = state.cells.map(mirror);
    state.cells.unshift(next);

    const index = state.foods.findIndex((food) => food.x === next.x && food.y === next.y);
    if (index !== -1) {
      const food = state.foods[index];
      state.foods.splice(index, 1);
      eat(food, now);
    } else if (state.grow > 0) {
      state.grow -= 1;
    } else {
      state.cells.pop();
    }

    for (const food of state.foods) {
      if (food.kind !== 'moving' || now < food.moveAt) continue;
      food.moveAt = now + 420;
      const candidates = [DIRS.up, DIRS.down, DIRS.left, DIRS.right];
      const dir = candidates[Math.floor(rnd() * 4)];
      const nx = food.x + dir.x;
      const ny = food.y + dir.y;
      const inside = nx >= 0 && ny >= 0 && nx < state.cols && ny < state.rows;
      const blocked = state.cells.some((cell) => cell.x === nx && cell.y === ny);
      const taken = state.foods.some((other) => other !== food && other.x === nx && other.y === ny);
      if (inside && !blocked && !taken) {
        food.x = nx;
        food.y = ny;
      }
    }

    state.foods = state.foods.filter((food) => !food.ttl || now - food.bornAt < food.ttl);

    while (state.foods.length < FOOD_COUNT) {
      if (!spawnFood(now, state.foods.length === 0 ? 'apple' : null)) break;
    }

    if (state.cells.length >= state.cols * state.rows) {
      state.phase = 'won';
      return 'won';
    }

    return 'ok';
  }

  function eat(food: Food, now: number): void {
    // `step()` sudah menambah satu segmen lewat `unshift`, jadi di sini hanya
    // selisih dari 1 yang ditangani: positif tumbuh lagi, negatif memotong.
    const extra = food.grow - 1;

    if (extra > 0) {
      state.grow += extra;
    } else if (extra < 0) {
      state.cells.length = Math.max(MIN_LENGTH, state.cells.length + extra);
      state.grow = 0;
    }

    state.score += food.score;
    state.eaten += 1;
    if (state.eaten % COMBO_EVERY === 0) state.score += COMBO_BONUS;
    state.tongueAt = now + 60;
  }

  /** Majukan simulasi `dt` milidetik; kembalikan kejadian untuk audio dan efek. */
  function update(dt: number, now: number): GameEvent[] {
    const events: GameEvent[] = [];
    if (state.phase !== 'playing') return events;

    state.elapsed += dt;
    state.stepMs = stepMsFor(state.elapsed);
    state.accumulator += dt;

    let guard = 0;
    while (state.accumulator >= state.stepMs && guard < 4) {
      state.accumulator -= state.stepMs;
      guard += 1;

      const before = state.cells.length;
      const scoreBefore = state.score;
      const outcome = step(now);

      if (outcome === 'over') {
        events.push({ type: 'die', reason: state.deadReason });
        break;
      }
      if (outcome === 'won') {
        events.push({ type: 'win' });
        break;
      }
      if (state.score !== scoreBefore) {
        events.push({ type: 'eat', gain: state.score - scoreBefore });
      } else if (state.cells.length !== before) {
        events.push({ type: 'eat', gain: 0 });
      }
    }

    return events;
  }

  function stepProgress(): number {
    if (state.phase !== 'playing') return 1;
    return Math.min(1, state.accumulator / state.stepMs);
  }

  function pause(): boolean {
    if (state.phase !== 'playing') return false;
    state.phase = 'paused';
    return true;
  }

  function resume(): boolean {
    if (state.phase !== 'paused') return false;
    state.phase = 'playing';
    state.accumulator = 0;
    return true;
  }

  return {
    state,
    start,
    update,
    turn,
    pause,
    resume,
    reset,
    setGrid,
    stepProgress,
  };
}
