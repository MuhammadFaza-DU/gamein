/**
 * Mesin Memory GameIn — logika murni, tanpa DOM.
 *
 * Mekanik tanda tangan: **Jejak Ingatan**.
 * Kartu yang dibuka tapi tidak berpasangan menyimpan bayangan simbolnya di
 * punggung kartu, lalu bayangan itu MEMUDAR dalam 7 detik. Kesalahan jadi
 * informasi yang berguna — tapi sementara, seperti ingatan sungguhan.
 *
 * Tanpa peluruhan, mekanik ini akan merusak permainan: setelah cukup banyak
 * kesalahan, semua kartu akan bertanda dan papan jadi terbuka. Peluruhan
 * membuatnya tetap menuntut ingatan, bukan meniadakannya.
 */

import {
  TIMING, STAGES, TIMED_STAGE, TIMER_MS, SCORE, SYMBOLS,
  bestShape, multiplierFor, efficiencyBonus, makeRng, strSeed, traceStrength,
  type GridShape,
} from './rules';

export type Phase = 'idle' | 'playing' | 'locked' | 'stageclear' | 'won' | 'paused';

export interface Card {
  /** Indeks stabil; tidak berubah saat papan disusun ulang. */
  i: number;
  sym: string;
  matched: boolean;
  faceUp: boolean;
  /** Waktu (ms) kartu mulai berbalik. */
  flipAt: number;
  /** Waktu (ms) kartu mulai dibagikan. */
  dealAt: number;
  /** Simbol yang tersimpan sebagai Jejak Ingatan; null bila tidak ada. */
  traceSym: string | null;
  traceAt: number;
  wrongAt: number;
  matchAt: number;
  /** Penanda kecil untuk animasi (dipakai renderer). */
  pin: number;
}

export type MemoryEvent =
  | { type: 'stageStart'; stage: number; cols: number; rows: number; at?: number }
  | { type: 'flip'; index: number; sym: string; at?: number }
  | {
      type: 'pair';
      gain: number;
      mult: number;
      streak: number;
      a: number;
      b: number;
      sym: string;
      at?: number;
    }
  | { type: 'wrong'; a: number; b: number; symA: string; symB: string; at?: number }
  | {
      type: 'stageClear';
      stage: number;
      bonus: number;
      flips: number;
      pairs: number;
      perfect: boolean;
      at?: number;
    }
  | { type: 'timeout'; stage: number; at?: number }
  | { type: 'won'; score: number; at?: number };

export interface MemoryState {
  phase: Phase;
  /** 0-based. */
  stage: number;
  cols: number;
  rows: number;
  pairs: number;
  portrait: boolean;

  cards: Card[];
  firstPick: number;
  secondPick: number;
  /** Waktu (ms) sampai papan boleh dibuka lagi. */
  lockedUntil: number;

  streak: number;
  bestStreak: number;
  score: number;
  flips: number;
  pairsFound: number;
  /** Skor di awal tahap; dipakai mengembalikan skor saat waktu habis. */
  stageStartScore: number;

  timed: boolean;
  timeLeft: number;

  /** Ruang nyata untuk papan (diisi controller). */
  availW: number;
  availH: number;

  /** Jam mesin dalam milidetik. */
  time: number;
  dealUntil: number;
  events: MemoryEvent[];
  stats: { wrongs: number; perfectStages: number };

  /** Fase sebelum jeda, supaya resume mengembalikan playing/locked. */
  pausedFrom?: Phase;
}

export interface MemoryEngine {
  state: MemoryState;
  start(seed?: number): MemoryState;
  restartStage(seed?: number): MemoryState;
  flip(index: number): boolean;
  canFlip(index: number): boolean;
  update(dtMs: number): MemoryEvent[];
  nextStage(seed?: number): boolean;
  setPortrait(portrait: boolean): boolean;
  setViewport(availW: number, availH: number): void;
  relayout(): boolean;
  traceOf(card: Card | null | undefined): number;
  isLocked(): boolean;
  pause(): boolean;
  resume(): boolean;
  /** Susun papan tertentu tanpa memulai ronde; dipakai controller & test. */
  buildStage(stageIndex: number, seed: number): MemoryState;
}

export function createEngine(): MemoryEngine {
  const state: MemoryState = {
    phase: 'idle',
    stage: 0,
    cols: 0,
    rows: 0,
    pairs: 0,
    portrait: false,

    cards: [],
    firstPick: -1,
    secondPick: -1,
    lockedUntil: 0,

    streak: 0,
    bestStreak: 0,
    score: 0,
    flips: 0,
    pairsFound: 0,
    stageStartScore: 0,

    timed: false,
    timeLeft: TIMER_MS,

    availW: 0,
    availH: 0,

    time: 0,
    dealUntil: 0,
    events: [],
    stats: { wrongs: 0, perfectStages: 0 },
  };

  const emit = (ev: MemoryEvent): void => {
    ev.at = state.time;
    state.events.push(ev);
  };

  /* ---------------- Papan ---------------- */

  /**
   * Susun papan untuk satu tahap.
   *
   * `seed` membuat pengacakan bisa diulang — dipakai unit test supaya
   * hasilnya deterministik, dan nanti berguna kalau mau mode harian.
   */
  function buildStage(stageIndex: number, seed: number): MemoryState {
    const stage = STAGES[stageIndex] || STAGES[0];
    const cards = stage.cols * stage.rows;

    // Bentuk grid dipilih dari ruang NYATA (kalau sudah diketahui), supaya
    // kartu selalu sebesar mungkin. `availW/availH` diisi oleh `setViewport`.
    const shape: GridShape =
      state.availW > 0 && state.availH > 0
        ? bestShape(cards, state.availW, state.availH)
        : bestShape(cards, stage.cols * 100, stage.rows * 100);

    state.stage = stageIndex;
    state.cols = shape.cols;
    state.rows = shape.rows;
    state.pairs = shape.pairs;

    const rng = makeRng(seed >>> 0);
    const total = cards;

    // Pilih simbol: acak urutan deck, lalu ambil sebanyak pasangan.
    const pool = SYMBOLS.map((s) => s.id);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosen = pool.slice(0, state.pairs);

    // Tiap simbol dua kali, lalu kocok posisi.
    const deck = [];
    for (const id of chosen) {
      deck.push(id, id);
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const now = state.time;
    state.cards = deck.slice(0, total).map((sym, i) => ({
      i,
      sym,
      matched: false,
      faceUp: false,
      flipAt: -1e9,
      dealAt: now + i * TIMING.dealStagger,
      traceSym: null,
      traceAt: -1e9,
      wrongAt: -1e9,
      matchAt: -1e9,
      pin: 0,
    }));

    state.firstPick = -1;
    state.secondPick = -1;
    state.pairsFound = 0;
    state.flips = 0;
    state.streak = 0;
    state.stageStartScore = state.score;

    state.timed = stageIndex === TIMED_STAGE;
    state.timeLeft = TIMER_MS;

    // Papan terkunci selama kartu dibagikan.
    state.dealUntil = now + total * TIMING.dealStagger + TIMING.flip;
    state.lockedUntil = state.dealUntil;
    state.phase = 'playing';

    emit({ type: 'stageStart', stage: stageIndex, cols: state.cols, rows: state.rows });
    return state;
  }

  /* ---------------- Siklus ---------------- */

  function start(seed?: number): MemoryState {
    state.score = 0;
    state.bestStreak = 0;
    state.stats = { wrongs: 0, perfectStages: 0 };
    state.events.length = 0;
    state.time = 0;
    buildStage(0, seed === undefined ? (Date.now() & 0xffffffff) : seed);
    return state;
  }

  function restartStage(seed?: number): MemoryState {
    state.score = state.stageStartScore;
    buildStage(state.stage, seed === undefined ? (Date.now() & 0xffffffff) : seed);
    return state;
  }

  /* ---------------- Aksi pemain ---------------- */

  function isLocked(): boolean {
    return state.time < state.lockedUntil;
  }

  function canFlip(i: number): boolean {
    const card = state.cards[i];
    if (!card) return false;
    if (state.phase !== 'playing') return false;
    if (isLocked()) return false;
    if (card.matched) return false;
    if (card.faceUp) return false;
    if (state.firstPick >= 0 && state.secondPick >= 0) return false;
    return true;
  }

  function flip(i: number): boolean {
    if (!canFlip(i)) return false;
    const card = state.cards[i];
    const now = state.time;

    card.faceUp = true;
    card.flipAt = now;
    // Melihat kartu berarti jejak di kartu itu sudah tidak diperlukan.
    card.traceSym = null;
    card.traceAt = -1e9;
    state.flips += 1;

    emit({ type: 'flip', index: i, sym: card.sym });

    if (state.firstPick < 0) {
      state.firstPick = i;
      return true;
    }

    state.secondPick = i;
    resolve();
    return true;
  }

  function resolve(): void {
    const a = state.cards[state.firstPick];
    const b = state.cards[state.secondPick];
    if (!a || !b) return;

    const now = state.time;

    if (a.sym === b.sym) {
      a.matched = true;
      b.matched = true;
      a.matchAt = now;
      b.matchAt = now;

      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const mult = multiplierFor(state.streak);
      const gain = Math.round(SCORE.pair * mult);
      state.score += gain;
      state.pairsFound += 1;

      // Kunci pendek: setelah cocok pemain tidak perlu waktu menghafal.
      state.lockedUntil = now + TIMING.matchHold;
      state.phase = 'locked';

      emit({
        type: 'pair',
        gain,
        mult,
        streak: state.streak,
        a: a.i,
        b: b.i,
        sym: a.sym,
      });
    } else {
      state.streak = 0;
      state.stats.wrongs += 1;

      // Jejak Ingatan: kedua kartu menyimpan bayangan simbolnya.
      for (const c of [a, b]) {
        c.traceSym = c.sym;
        c.traceAt = now;
        c.wrongAt = now;
      }

      // Kunci panjang: setelah salah pemain justru butuh waktu menghafal.
      state.lockedUntil = now + TIMING.wrongHold;
      state.phase = 'locked';

      emit({ type: 'wrong', a: a.i, b: b.i, symA: a.sym, symB: b.sym });
    }
  }

  /** Lepas kunci setelah durasi tahan selesai. */
  function releaseLock(): void {
    if (state.phase !== 'locked') return;
    if (state.time < state.lockedUntil) return;

    const a = state.cards[state.firstPick];
    const b = state.cards[state.secondPick];

    if (a && b && !a.matched) {
      a.faceUp = false;
      b.faceUp = false;
    }

    state.firstPick = -1;
    state.secondPick = -1;
    state.phase = 'playing';
  }

  function finishStage(): void {
    const bonus = efficiencyBonus(state.pairs, state.flips);
    state.score += bonus;
    if (state.flips === state.pairs * 2) state.stats.perfectStages += 1;

    emit({
      type: 'stageClear',
      stage: state.stage,
      bonus,
      flips: state.flips,
      pairs: state.pairs,
      perfect: state.flips === state.pairs * 2,
    });

    if (state.stage + 1 < STAGES.length) {
      state.phase = 'stageclear';
      // Jeda sebelum papan berikutnya dibagikan.
      state.lockedUntil = state.time + 1500;
    } else {
      state.phase = 'won';
      emit({ type: 'won', score: state.score });
    }
  }

  /* ---------------- Waktu ---------------- */

  function tickTimer(dtMs: number): void {
    if (!state.timed) return;
    if (state.phase !== 'playing' && state.phase !== 'locked') return;

    state.timeLeft = Math.max(0, state.timeLeft - dtMs);

    if (state.timeLeft <= 0) {
      // Waktu habis: skor tahap ini dikembalikan, papan diulang dengan susunan
      // yang sama supaya pemain memakai apa yang sudah dipelajarinya.
      emit({ type: 'timeout', stage: state.stage });
      const seed = strSeed(`retry-${state.stage}-${Math.floor(state.time)}`);
      state.score = state.stageStartScore;
      buildStage(state.stage, seed);
    }
  }

  function update(dtMs: number): MemoryEvent[] {
    state.events.length = 0;
    if (state.phase === 'idle' || state.phase === 'won' || state.phase === 'paused') return state.events;

    const dt = Math.min(120, Math.max(0, dtMs));
    state.time += dt;

    releaseLock();
    tickTimer(dt);

    if (state.phase === 'playing' && state.pairsFound === state.pairs && state.pairs > 0) {
      finishStage();
    }

    // Naik ke tahap berikutnya setelah jeda singkat.
    if (state.phase === 'stageclear' && state.time >= state.lockedUntil) {
      buildStage(state.stage + 1, (Date.now() + state.stage * 7919) & 0xffffffff);
    }

    return state.events;
  }

  /** Lanjut dari layar "tahap selesai" (dipanggil UI, bukan otomatis). */
  function nextStage(seed?: number): boolean {
    if (state.phase !== 'stageclear') return false;
    buildStage(state.stage + 1, seed === undefined ? (Date.now() & 0xffffffff) : seed);
    return true;
  }

  /**
   * Jeda dari fase playing, locked, atau stageclear. Disimpan `pausedFrom` supaya resume
   * mengembalikan fase yang benar — bukan selalu playing, karena papan bisa
   * sedang terkunci saat pemain menekan jeda.
   */
  function pause(): boolean {
    if (state.phase !== 'playing' && state.phase !== 'locked' && state.phase !== 'stageclear') return false;
    state.pausedFrom = state.phase;
    state.phase = 'paused';
    return true;
  }

  function resume(): boolean {
    if (state.phase !== 'paused') return false;
    state.phase = state.pausedFrom ?? 'playing';
    state.pausedFrom = undefined;
    return true;
  }

  function setPortrait(portrait: boolean): boolean {
    if (state.portrait === portrait) return false;
    state.portrait = portrait;
    return true;
  }

  /** Beri tahu mesin ruang yang tersedia, supaya bentuk grid optimal. */
  function setViewport(availW: number, availH: number): void {
    state.availW = Math.max(0, availW);
    state.availH = Math.max(0, availH);
  }

  /** Kekuatan jejak 0..1 untuk sebuah kartu (0 = tak terlihat). */
  function traceOf(card: Card | null | undefined): number {
    return traceStrength(card, state.time);
  }

  /** Susun ulang bentuk grid memakai ruang terbaru, tanpa mengubah progres. */
  function relayout(): boolean {
    if (!state.cards.length) return false;
    const cards = state.cards.length;
    const shape = (state.availW > 0 && state.availH > 0)
      ? bestShape(cards, state.availW, state.availH)
      : null;
    if (!shape) return false;
    if (shape.cols === state.cols && shape.rows === state.rows) return false;

    // Simpan keadaan tiap kartu, lalu pindahkan ke bentuk baru berdasarkan
    // urutan indeks (bukan posisi), supaya simbol & status tetap.
    const saved = state.cards.map((c) => ({
      sym: c.sym,
      matched: c.matched,
      faceUp: c.faceUp,
      flipAt: c.flipAt,
      traceSym: c.traceSym,
      traceAt: c.traceAt,
      wrongAt: c.wrongAt,
      matchAt: c.matchAt,
      dealAt: c.dealAt,
    }));

    state.cols = shape.cols;
    state.rows = shape.rows;
    state.cards = saved.map((c, i) => ({ ...c, i })) as Card[];

    // Pilihan yang sedang berjalan bisa menunjuk indeks yang sama (indeks
    // tidak berubah), jadi tidak perlu disesuaikan.
    return true;
  }

  return {
    state,
    start,
    restartStage,
    flip,
    canFlip,
    update,
    nextStage,
    setPortrait,
    setViewport,
    relayout,
    traceOf,
    isLocked,
    pause,
    resume,
    buildStage,
  };
}
