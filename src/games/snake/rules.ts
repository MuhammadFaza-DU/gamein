/**
 * Konstanta dan aturan Snake. Semua angka diturunkan dari pengukuran tiga
 * referensi (Google Snake, snake-game.io, Neon Serpent) — lihat
 * `docs/game-specs/snake.md`. Modul ini murni: tanpa DOM, aman diimpor di Node.
 */

export interface Dir {
  x: number;
  y: number;
}

export type DirName = 'up' | 'down' | 'left' | 'right';

export type FoodKind =
  | 'apple'
  | 'gold'
  | 'rare'
  | 'moving'
  | 'timed'
  | 'mystery'
  | 'rainbow'
  | 'poison'
  | 'bomb'
  | 'diamond';

export interface FoodType {
  kind: FoodKind;
  /** Peluang relatif saat makanan dipilih. */
  weight: number;
  /** Tambahan panjang saat dimakan (negatif memotong badan). */
  grow: number;
  score: number;
  /** Umur makanan dalam ms; 0 = tidak pernah kedaluwarsa. */
  ttl: number;
  label: string;
}

export interface Grid {
  cols: number;
  rows: number;
}

export const COLS = 21;
export const ROWS = 15;

/**
 * Grid menyesuaikan bentuk ruang yang tersedia. Jumlah sel selalu sama (315),
 * jadi yang dipilih adalah orientasi yang menghasilkan sel TERBESAR — bukan
 * sekadar "portrait kalau layar lebih tinggi", karena ruang yang tersedia
 * untuk papan sudah dikurangi HUD dan tombol arah.
 *
 * `current` membuat pilihan punya histeresis: orientasi yang sedang dipakai
 * dipertahankan selama selnya tidak lebih kecil dari 95% pilihan terbaik. Tanpa
 * ini, perubahan tinggi beberapa piksel (bilah alamat peramban muncul/hilang)
 * bisa menukar papan di tengah ronde, dan penukaran itu menjeda permainan.
 */
export function gridFor(width: number, height: number, current?: Grid): Grid {
  const w = Number.isFinite(width) && width > 0 ? width : COLS;
  const h = Number.isFinite(height) && height > 0 ? height : ROWS;

  const cellLandscape = Math.min(w / COLS, h / ROWS);
  const cellPortrait = Math.min(w / ROWS, h / COLS);
  const best: Grid =
    cellPortrait > cellLandscape ? { cols: ROWS, rows: COLS } : { cols: COLS, rows: ROWS };

  if (!current) return best;

  const cellOf = (grid: Grid) => Math.min(w / grid.cols, h / grid.rows);
  const cellCurrent = cellOf(current);
  const cellBest = cellOf(best);
  const same = current.cols === best.cols && current.rows === best.rows;

  if (!same && cellCurrent >= cellBest * 0.95) return current;
  return best;
}

/** ms per langkah saat mulai. */
export const BASE_STEP_MS = 135;
/** Plafon kecepatan: tidak lebih cepat dari ini walau sudah lama bermain. */
export const MIN_STEP_MS = 70;
/** Setiap 10 detik langkah dipercepat 8 ms sampai menyentuh plafon. */
export const SPEEDUP_EVERY_MS = 10000;
export const SPEEDUP_STEP_MS = 8;
/** Berapa belokan yang boleh diantre sekaligus. */
export const INPUT_BUFFER = 2;

/** Tingkat kecepatan tertinggi: setelah ini `stepMsFor` tidak turun lagi. */
export const MAX_LEVEL = 1 + Math.ceil((BASE_STEP_MS - MIN_STEP_MS) / SPEEDUP_STEP_MS);

export const DIRS: Record<DirName, Dir> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const KEY_TO_DIR: Record<string, DirName> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
};

/**
 * Jenis makanan. `weight` menentukan peluang relatif saat spawn; `kind`
 * dipakai renderer untuk memilih bentuk dan warna.
 */
export const FOOD_TYPES: readonly FoodType[] = [
  { kind: 'apple', weight: 60, grow: 1, score: 10, ttl: 0, label: 'apel' },
  { kind: 'gold', weight: 17, grow: 1, score: 50, ttl: 14000, label: 'emas' },
  { kind: 'rare', weight: 15, grow: 1, score: 25, ttl: 16000, label: 'buah langka' },
  { kind: 'moving', weight: 12, grow: 1, score: 15, ttl: 0, label: 'berpindah' },
  { kind: 'timed', weight: 12, grow: 1, score: 20, ttl: 9000, label: 'berbatas waktu' },
  { kind: 'mystery', weight: 11, grow: 2, score: 30, ttl: 0, label: 'misteri' },
  { kind: 'rainbow', weight: 10, grow: 2, score: 20, ttl: 0, label: 'pelangi' },
  { kind: 'poison', weight: 9, grow: -1, score: 0, ttl: 0, label: 'racun' },
  { kind: 'bomb', weight: 6, grow: -3, score: 0, ttl: 0, label: 'bom' },
  { kind: 'diamond', weight: 5, grow: 1, score: 75, ttl: 12000, label: 'berlian' },
];

const TOTAL_WEIGHT = FOOD_TYPES.reduce((sum, food) => sum + food.weight, 0);

export type Random = () => number;

/** Pilih jenis makanan berbobot; `rnd` bisa diganti untuk test deterministik. */
export function pickFoodType(rnd: Random = Math.random): FoodType {
  let roll = rnd() * TOTAL_WEIGHT;
  for (const food of FOOD_TYPES) {
    roll -= food.weight;
    if (roll <= 0) return food;
  }
  return FOOD_TYPES[0];
}

/** Jumlah makanan yang tampil bersamaan. */
export const FOOD_COUNT = 3;
/** Panjang awal ular. */
export const START_LENGTH = 4;
/** Panjang minimum setelah kena racun atau bom. */
export const MIN_LENGTH = 3;
/** Bonus setiap 5 makanan yang dimakan. */
export const COMBO_EVERY = 5;
export const COMBO_BONUS = 50;

/** ms per langkah berdasarkan waktu bermain. */
export function stepMsFor(elapsedMs: number): number {
  const safe = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const tiers = Math.floor(safe / SPEEDUP_EVERY_MS);
  return Math.max(MIN_STEP_MS, BASE_STEP_MS - tiers * SPEEDUP_STEP_MS);
}

/**
 * Level yang ditampilkan HUD = tingkat kecepatan, karena versi ini tidak
 * memakai level berbasis jumlah makanan. Berhenti naik saat kecepatan mentok.
 */
export function levelFor(elapsedMs: number): number {
  const safe = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const tiers = Math.floor(safe / SPEEDUP_EVERY_MS);
  return Math.min(MAX_LEVEL, 1 + Math.max(0, tiers));
}

/** Apakah arah baru berlawanan dengan arah lama. */
export function isOpposite(a: Dir, b: Dir): boolean {
  return a.x === -b.x && a.y === -b.y;
}
