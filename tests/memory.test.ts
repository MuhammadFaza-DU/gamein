/**
 * Unit test mesin Memory — tanpa browser, tanpa DOM.
 *
 * Diadaptasi dari `lab/_test/memory.test.mjs` (601 assertion). Isi pengujian
 * dipertahankan; yang berubah hanya harness (`ok/eq/near` menjadi `expect`) dan
 * nama `_buildStage` menjadi `buildStage`.
 */

import { describe, expect, it } from 'vitest';
import { createEngine, type MemoryEngine } from '../src/games/memory/engine';
import {
  CARD,
  SCORE,
  STAGES,
  SYMBOLS,
  TIMED_STAGE,
  TIMER_MS,
  TIMING,
  bestShape,
  cardSizeFor,
  efficiencyBonus,
  gapFracFor,
  gridFor,
  makeRng,
  multiplierFor,
  strSeed,
} from '../src/games/memory/rules';
import { SYMBOL_IDS, hasSymbol } from '../src/games/memory/symbols';
import { describeCard } from '../src/games/memory/position';

it('announces position, revealing symbols only on exposed cards',()=>{
  const engine=setup();
  const index=engine.state.cols+1;
  const card=engine.state.cards[index];
  expect(describeCard(engine.state,index)).toEqual({row:2,col:2,state:'hidden',symbol:''});
  advance(engine,3000);
  engine.flip(index);
  expect(describeCard(engine.state,index)).toEqual({row:2,col:2,state:'open',symbol:card.sym});
});

it('restart stage preserves all points from earlier boards',()=>{
  const g=setup();
  g.state.score=1900;
  g.buildStage(1,120);
  g.state.score+=200;
  g.restartStage();
  expect([g.state.score,g.state.stage]).toEqual([1900,1]);
});

/** Majukan mesin sampai durasi terpenuhi. */
function advance(engine: MemoryEngine, ms: number, step = 16): void {
  let t = 0;
  while (t < ms) {
    engine.update(step);
    t += step;
  }
}

function setup(seed = 12345, portrait = false): MemoryEngine {
  const engine = createEngine();
  engine.setPortrait(portrait);
  engine.start(seed);
  return engine;
}

/** Kelompokkan indeks kartu per simbol. */
function pairsBySymbol(engine: MemoryEngine): Map<string, number[]> {
  const map = new Map<string, number[]>();
  for (const card of engine.state.cards) {
    const list = map.get(card.sym) ?? [];
    list.push(card.i);
    map.set(card.sym, list);
  }
  return map;
}

describe('papan awal', () => {
  it('memulai tahap 1 dengan 12 kartu dan 6 pasangan', () => {
    const s = setup().state;

    expect(s.stage).toBe(0);
    expect(s.score).toBe(0);
    expect(`${s.cols}x${s.rows}`).toBe('4x3');
    expect(s.cards).toHaveLength(12);
    expect(s.pairs).toBe(6);
  });

  it('tiap simbol muncul tepat dua kali dan semua kartu tertutup', () => {
    const s = setup().state;

    const counts = new Map<string, number>();
    for (const card of s.cards) counts.set(card.sym, (counts.get(card.sym) ?? 0) + 1);

    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect(counts.size).toBe(s.pairs);
    expect(s.cards.every((c) => !c.faceUp)).toBe(true);
    expect(s.cards.every((c) => !c.matched)).toBe(true);
  });

  it('pengacakan deterministik untuk seed yang sama', () => {
    const a = setup(777).state.cards.map((c) => c.sym).join(',');
    const b = setup(777).state.cards.map((c) => c.sym).join(',');
    expect(a).toBe(b);

    const c = setup(778).state.cards.map((x) => x.sym).join(',');
    expect(c).not.toBe(a);
  });
});

describe('kunci papan saat dibagikan', () => {
  it('terkunci saat pembagian lalu terbuka', () => {
    const engine = setup();

    expect(engine.isLocked()).toBe(true);
    expect(engine.flip(0)).toBe(false);

    advance(engine, 12 * TIMING.dealStagger + TIMING.flip + 60);

    expect(engine.isLocked()).toBe(false);
    expect(engine.flip(0)).toBe(true);
  });
});

describe('membalik & memasangkan', () => {
  it('mencocokkan pasangan menambah skor dan mengunci sebentar', () => {
    const engine = setup();
    advance(engine, 800);

    const s = engine.state;
    const target = s.cards[0].sym;
    const partner = s.cards.findIndex((c, i) => i !== 0 && c.sym === target);

    expect(engine.flip(0)).toBe(true);
    expect(s.cards[0].faceUp).toBe(true);
    expect(s.flips).toBe(1);

    expect(engine.flip(partner)).toBe(true);
    expect(s.cards[0].matched && s.cards[partner].matched).toBe(true);
    expect(s.pairsFound).toBe(1);
    expect(s.flips).toBe(2);
    expect(s.streak).toBe(1);
    expect(s.score).toBe(100);
    expect(s.phase).toBe('locked');

    advance(engine, TIMING.matchHold + 40);
    expect(s.phase).toBe('playing');
    expect(s.cards[0].faceUp && s.cards[partner].faceUp).toBe(true);
  });
});

describe('salah: Jejak Ingatan', () => {
  it('memasang jejak di kedua kartu dan mengunci lebih lama', () => {
    const engine = setup();
    advance(engine, 800);
    const s = engine.state;

    const a = 0;
    const b = s.cards.findIndex((c, i) => i !== 0 && c.sym !== s.cards[0].sym);

    engine.flip(a);
    engine.flip(b);

    expect(s.cards[a].matched).toBe(false);
    expect(s.streak).toBe(0);
    expect(s.pairsFound).toBe(0);
    expect(s.stats.wrongs).toBe(1);

    expect(s.cards[a].traceSym).toBe(s.cards[a].sym);
    expect(s.cards[b].traceSym).toBe(s.cards[b].sym);
    expect(Math.abs(engine.traceOf(s.cards[a]) - 1)).toBeLessThanOrEqual(0.02);

    expect(TIMING.wrongHold).toBeGreaterThan(TIMING.matchHold);

    advance(engine, TIMING.wrongHold + 40);
    expect(!s.cards[a].faceUp && !s.cards[b].faceUp).toBe(true);
    expect(s.firstPick).toBe(-1);
    expect(s.secondPick).toBe(-1);
  });

  it('jejak memudar lalu hilang', () => {
    const engine = setup();
    advance(engine, 800);
    const s = engine.state;

    const b = s.cards.findIndex((c, i) => i !== 0 && c.sym !== s.cards[0].sym);
    engine.flip(0);
    engine.flip(b);
    advance(engine, TIMING.wrongHold + 60);

    const strengthNow = engine.traceOf(s.cards[0]);
    expect(strengthNow).toBeGreaterThan(0.8);

    advance(engine, TIMING.traceFade * 0.5);
    const strengthMid = engine.traceOf(s.cards[0]);
    expect(strengthMid).toBeGreaterThan(0.2);
    expect(strengthMid).toBeLessThan(0.7);

    advance(engine, TIMING.traceFade);
    expect(engine.traceOf(s.cards[0])).toBe(0);
  });

  it('membalik kartu berjejak menghapus jejaknya', () => {
    const engine = setup();
    advance(engine, 800);
    const s = engine.state;

    const b = s.cards.findIndex((c, i) => i !== 0 && c.sym !== s.cards[0].sym);
    engine.flip(0);
    engine.flip(b);
    advance(engine, TIMING.wrongHold + 60);

    expect(engine.traceOf(s.cards[0])).toBeGreaterThan(0);
    engine.flip(0);
    expect(s.cards[0].traceSym).toBeNull();
    expect(engine.traceOf(s.cards[0])).toBe(0);
  });
});

describe('pengali streak', () => {
  it('naik 0,5 per pasangan sampai ×3', () => {
    expect(multiplierFor(1)).toBe(1);
    expect(multiplierFor(2)).toBe(1.5);
    expect(multiplierFor(3)).toBe(2);
    expect(multiplierFor(4)).toBe(2.5);
    expect(multiplierFor(5)).toBe(3);
    expect(multiplierFor(9)).toBe(3);
    expect(multiplierFor(0)).toBe(1);
  });

  it('rantai 5 pasangan memberi 100+150+200+250+300', () => {
    const engine = setup(2024);
    advance(engine, 800);
    const s = engine.state;

    const pairs = [...pairsBySymbol(engine).values()].slice(0, 5);
    for (const [a, b] of pairs) {
      advance(engine, TIMING.matchHold + 40);
      engine.flip(a);
      engine.flip(b);
    }

    expect(s.streak).toBe(5);
    expect(s.score).toBe(1000);
  });
});

describe('bonus efisiensi', () => {
  it('maksimum saat tiap kartu dibuka sekali', () => {
    expect(efficiencyBonus(6, 12)).toBe(1200);
    expect(efficiencyBonus(6, 24)).toBe(600);
    expect(efficiencyBonus(6, 36)).toBe(400);
    expect(efficiencyBonus(6, 30)).toBeLessThan(efficiencyBonus(6, 18));
    expect(efficiencyBonus(6, 0)).toBe(0);
    expect(SCORE.efficiency).toBe(1200);
  });
});

describe('selesai tahap & naik tahap', () => {
  it('semua pasangan ketemu memicu stageclear lalu tahap 2', () => {
    const engine = setup(4242);
    advance(engine, 900);
    const s = engine.state;

    for (const [a, b] of pairsBySymbol(engine).values()) {
      advance(engine, TIMING.matchHold + 40);
      engine.flip(a);
      engine.flip(b);
    }
    advance(engine, TIMING.matchHold + 60);

    expect(s.pairsFound).toBe(6);
    expect(s.phase).toBe('stageclear');
    expect(engine.pause()).toBe(true);
    const pausedAt = s.time;
    advance(engine, 3000);
    expect(s.time).toBe(pausedAt);
    expect(s.stage).toBe(0);
    expect(engine.resume()).toBe(true);
    expect(s.phase).toBe('stageclear');
    expect(s.score).toBeGreaterThanOrEqual(1000 + 1200);

    advance(engine, 1700);
    expect(s.stage).toBe(1);
    expect(`${s.cols}x${s.rows}`).toBe('4x4');
    expect(s.cards).toHaveLength(16);
  });
});

describe('delapan tahap', () => {
  it('tiap tahap genap, pasangannya wajar, dan simbolnya cukup', () => {
    expect(STAGES).toHaveLength(8);

    for (const [i, stage] of STAGES.entries()) {
      const g = gridFor(i, false);
      expect(g.cards % 2).toBe(0);
      expect(g.pairs).toBeGreaterThanOrEqual(6);
      expect(g.pairs).toBeLessThanOrEqual(24);
      expect(g.pairs).toBeLessThanOrEqual(SYMBOLS.length);
      expect(stage.cols * stage.rows).toBe(g.cards);
    }
  });

  it('portrait memilih bentuk sendiri, bukan sekadar menukar', () => {
    const land = gridFor(7, false);
    const port = gridFor(7, true);
    expect(land.cols).toBe(8);
    expect(port.cols).toBe(6);
    expect(land.cards).toBe(port.cards);
  });

  it('hanya tahap terakhir yang bertimer', () => {
    expect(TIMED_STAGE).toBe(STAGES.length - 1);

    const engine = setup(1);
    engine.buildStage(0, 99);
    expect(engine.state.timed).toBe(false);

    engine.buildStage(TIMED_STAGE, 99);
    expect(engine.state.timed).toBe(true);
    expect(engine.state.timeLeft).toBe(TIMER_MS);
  });
});

describe('timer tahap akhir', () => {
  it('berkurang wajar, lalu waktu habis mengulang papan', () => {
    const engine = setup(1);
    engine.buildStage(TIMED_STAGE, 99);
    const s = engine.state;

    advance(engine, 2000);
    expect(s.timeLeft).toBeLessThan(TIMER_MS);
    expect(s.timeLeft).toBeGreaterThan(TIMER_MS - 3000);

    const scoreAtStageStart = s.stageStartScore;
    s.timeLeft = 120;
    advance(engine, 400);

    expect(s.cards.every((c) => !c.matched)).toBe(true);
    expect(s.score).toBe(scoreAtStageStart);
    expect(s.stageStartScore).toBe(scoreAtStageStart);
    expect(s.timeLeft).toBeGreaterThan(TIMER_MS - 2000);
    expect(s.cards).toHaveLength(48);
  });
});

describe('portrait', () => {
  it('tahap 1 tetap 4x3 dan semua tahap memuat simbol', () => {
    const engine = createEngine();
    engine.setPortrait(true);
    engine.start(555);
    const s = engine.state;

    expect(`${s.cols}x${s.rows}`).toBe('4x3');
    expect(s.cards).toHaveLength(12);

    for (const [i] of STAGES.entries()) {
      const g = gridFor(i, true);
      expect(g.cards % 2).toBe(0);
      expect(g.pairs).toBeLessThanOrEqual(SYMBOLS.length);
    }
  });
});

describe('simbol', () => {
  it('24 simbol, semuanya punya penggambar, label, dan accent', () => {
    expect(SYMBOLS).toHaveLength(24);
    expect(SYMBOL_IDS).toHaveLength(24);

    for (const symbol of SYMBOLS) {
      expect(hasSymbol(symbol.id)).toBe(true);
      expect(typeof symbol.label).toBe('string');
      expect(symbol.label.length).toBeGreaterThan(0);
      expect(typeof symbol.accent).toBe('string');
    }

    const ids = new Set(SYMBOLS.map((s) => s.id));
    expect(ids.size).toBe(24);
    expect(SYMBOL_IDS.every((id) => ids.has(id))).toBe(true);
  });
});

describe('utilitas', () => {
  it('rng menghasilkan 0..1, tidak konstan, dan deterministik', () => {
    const rng = makeRng(42);
    const vals: number[] = [];
    for (let i = 0; i < 5; i += 1) vals.push(rng());

    expect(vals.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(new Set(vals).size).toBe(5);

    const rng2 = makeRng(42);
    const vals2: number[] = [];
    for (let i = 0; i < 5; i += 1) vals2.push(rng2());
    expect(vals.join(',')).toBe(vals2.join(','));
  });

  it('strSeed stabil, berbeda antar string, dan 32-bit', () => {
    expect(strSeed('gamein')).toBe(strSeed('gamein'));
    expect(strSeed('a')).not.toBe(strSeed('b'));
    expect(strSeed('x')).toBeGreaterThanOrEqual(0);
    expect(strSeed('x')).toBeLessThanOrEqual(0xffffffff);
  });
});

describe('aturan membalik', () => {
  it('tidak bisa membalik kartu yang sama atau kartu ketiga', () => {
    const engine = setup();
    advance(engine, 800);
    const s = engine.state;

    engine.flip(0);
    expect(engine.flip(0)).toBe(false);

    const other = s.cards.findIndex((c, i) => i !== 0 && c.sym !== s.cards[0].sym);
    engine.flip(other);
    expect(engine.flip(2)).toBe(false);
  });

  it('kartu yang sudah cocok tidak bisa dibalik lagi', () => {
    const engine = setup();
    advance(engine, 800);
    const s = engine.state;
    const partner = s.cards.findIndex((c, i) => i !== 0 && c.sym === s.cards[0].sym);

    engine.flip(0);
    engine.flip(partner);
    advance(engine, TIMING.matchHold + 60);

    expect(engine.canFlip(0)).toBe(false);
    expect(engine.canFlip(partner)).toBe(false);
  });
});

describe('regresi: papan tidak boleh terpotong', () => {
  const viewports: Array<[number, number]> = [
    [320, 640],
    [360, 780],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1366, 768],
    [1440, 900],
    [1600, 900],
    [1920, 1080],
    [2560, 1440],
  ];

  it('papan selalu muat di 12 viewport x 8 tahap', () => {
    for (const [vw, vh] of viewports) {
      const availW = vw - 16;
      const availH = vh - 120;

      for (const [i, stage] of STAGES.entries()) {
        const cards = stage.cols * stage.rows;
        const shape = bestShape(cards, availW, availH);
        const gapFrac = gapFracFor(cards);
        const { cardW, cardH } = cardSizeFor(shape.cols, shape.rows, availW, availH, gapFrac);

        const gapX = (cardW / CARD.fillW) * gapFrac;
        const gapY = (cardH / CARD.fillH) * gapFrac;
        const boardW = cardW * shape.cols + gapX * (shape.cols - 1);
        const boardH = cardH * shape.rows + gapY * (shape.rows - 1);
        const label = `${vw}x${vh} tahap ${i + 1}`;

        expect(boardW, `${label} lebar`).toBeLessThanOrEqual(availW + 0.5);
        expect(boardH, `${label} tinggi`).toBeLessThanOrEqual(availH + 0.5);
        expect(cardW > 10 && cardH > 10, `${label} kartu tidak nol`).toBe(true);
        expect(cardH / cardW, `${label} rasio`).toBeGreaterThanOrEqual(CARD.minRatio - 0.01);
        expect(cardH / cardW, `${label} rasio`).toBeLessThanOrEqual(CARD.maxRatio + 0.01);
      }
    }
  });

  it('pengunci rasio hanya menyusutkan sisi yang berlebih', () => {
    const tight = cardSizeFor(8, 2, 1200, 300, 0.038);
    expect(tight.cardH).toBeLessThanOrEqual(300);

    const tall = cardSizeFor(2, 8, 300, 1200, 0.038);
    expect(tall.cardW).toBeLessThanOrEqual(300);
  });

  it('luas kartu tidak bertambah saat tahap naik', () => {
    const availW = 1328;
    const availH = 630;
    let prevArea = Number.POSITIVE_INFINITY;

    for (const [i, stage] of STAGES.entries()) {
      const cards = stage.cols * stage.rows;
      const shape = bestShape(cards, availW, availH);
      const { cardW, cardH } = cardSizeFor(shape.cols, shape.rows, availW, availH, gapFracFor(cards));
      const area = cardW * cardH;

      expect(area, `tahap ${i + 1}`).toBeLessThanOrEqual(prevArea + 1);
      prevArea = area;
    }
  });
});
