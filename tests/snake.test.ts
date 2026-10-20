import { describe, expect, it } from 'vitest';
import { createGame, type Food } from '../src/games/snake/game';
import {
  COLS,
  FOOD_TYPES,
  MAX_LEVEL,
  ROWS,
  gridFor,
  levelFor,
  pickFoodType,
  stepMsFor,
} from '../src/games/snake/rules';

/** Makanan siap pakai: hanya field yang diuji yang perlu diisi. */
function makeFood(x: number, y: number, overrides: Partial<Food> = {}): Food {
  return {
    x,
    y,
    kind: 'apple',
    grow: 1,
    score: 10,
    ttl: 0,
    bornAt: 0,
    wobble: 0,
    moveAt: 0,
    ...overrides,
  };
}

describe('gridFor', () => {
  it('memakai 21x15 di lanskap dan 15x21 di portrait', () => {
    expect(gridFor(1280, 720)).toEqual({ cols: 21, rows: 15 });
    expect(gridFor(390, 844)).toEqual({ cols: 15, rows: 21 });
  });

  it('memilih orientasi yang selnya lebih besar, bukan sekadar rasio layar', () => {
    // 358x376 hampir persegi: portrait memberi sel 17,9 px, lanskap 17,0 px.
    expect(gridFor(358, 376)).toEqual({ cols: 15, rows: 21 });
    // 952x634 lebar: lanskap memberi sel 42,3 px, portrait 30,2 px.
    expect(gridFor(952, 634)).toEqual({ cols: 21, rows: 15 });
  });

  it('seri diputuskan ke lanskap', () => {
    expect(gridFor(315, 315)).toEqual({ cols: 21, rows: 15 });
  });

  it('mempertahankan orientasi sekarang bila selisihnya kecil (histeresis)', () => {
    // Di 330x331 portrait menang hanya 0,3% (15,76 px vs 15,71 px).
    const current = { cols: 21, rows: 15 };
    expect(gridFor(330, 331)).toEqual({ cols: 15, rows: 21 });
    expect(gridFor(330, 331, current)).toEqual(current);
  });

  it('tetap menukar bila selnya jelas lebih besar', () => {
    const current = { cols: 21, rows: 15 };
    expect(gridFor(390, 844, current)).toEqual({ cols: 15, rows: 21 });
    expect(gridFor(1280, 720, { cols: 15, rows: 21 })).toEqual({ cols: 21, rows: 15 });
  });

  it('jumlah sel selalu 315 di kedua orientasi', () => {
    const landscape = gridFor(1600, 900);
    const portrait = gridFor(320, 700);
    expect(landscape.cols * landscape.rows).toBe(COLS * ROWS);
    expect(portrait.cols * portrait.rows).toBe(COLS * ROWS);
  });
});

describe('stepMsFor', () => {
  it('mulai 135 ms dan memendek 8 ms tiap 10 detik', () => {
    expect(stepMsFor(0)).toBe(135);
    expect(stepMsFor(10000)).toBe(127);
    expect(stepMsFor(30000)).toBe(111);
  });

  it('berhenti di plafon 70 ms', () => {
    expect(stepMsFor(600000)).toBe(70);
  });
});

describe('levelFor', () => {
  it('mengikuti tingkat kecepatan, bukan jumlah makanan', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(9999)).toBe(1);
    expect(levelFor(10000)).toBe(2);
    expect(levelFor(20000)).toBe(3);
  });

  it('berhenti di MAX_LEVEL walau waktu terus berjalan', () => {
    expect(MAX_LEVEL).toBe(10);
    expect(levelFor(90000)).toBe(MAX_LEVEL);
    expect(levelFor(600000)).toBe(MAX_LEVEL);
  });
});

describe('pickFoodType', () => {
  it('memilih apel pada undian terendah dan berlian pada tertinggi', () => {
    expect(pickFoodType(() => 0).kind).toBe('apple');
    expect(pickFoodType(() => 0.9999).kind).toBe('diamond');
  });

  it('semua jenis makanan punya bobot positif dan totalnya masuk akal', () => {
    const total = FOOD_TYPES.reduce((sum, food) => sum + food.weight, 0);
    expect(total).toBe(157);
    for (const food of FOOD_TYPES) expect(food.weight).toBeGreaterThan(0);
  });
});

describe('createGame', () => {
  it('ular mulai di tengah dengan panjang 4 dan arah kanan', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    expect(game.state.cells.length).toBe(4);
    expect(game.state.dir).toEqual({ x: 1, y: 0 });
    expect(game.state.cells[0].y).toBe(Math.floor(ROWS / 2));
    expect(game.state.phase).toBe('playing');
  });

  it('menolak balik badan dan arah yang sama', () => {
    const game = createGame();
    game.start(0);
    expect(game.turn('left')).toBe(false);
    expect(game.turn('right')).toBe(false);
    expect(game.turn('up')).toBe(true);
  });

  it('menampung maksimal dua belokan', () => {
    const game = createGame();
    game.start(0);
    expect(game.turn('up')).toBe(true);
    expect(game.turn('left')).toBe(true);
    expect(game.turn('down')).toBe(false);
  });

  it('makan menambah panjang satu dan skor sepuluh', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    const head = game.state.cells[0];
    game.state.foods = [makeFood(head.x + 1, head.y)];
    const before = game.state.cells.length;

    game.update(135, 135);

    expect(game.state.score).toBe(10);
    expect(game.state.cells.length).toBe(before + 1);
  });

  it('memberi bonus 50 setiap lima makanan', () => {
    const game = createGame(() => 0.5);
    game.start(0);

    for (let i = 0; i < 5; i += 1) {
      const head = game.state.cells[0];
      game.state.foods = [makeFood(head.x + 1, head.y)];
      game.update(135, 135 * (i + 1));
    }

    expect(game.state.eaten).toBe(5);
    expect(game.state.score).toBe(100);
  });

  it('menabrak dinding mengakhiri ronde', () => {
    const game = createGame(() => 0.5);
    game.start(0);

    let steps = 0;
    while (game.state.phase === 'playing' && steps < 100) {
      game.update(135, steps * 135);
      steps += 1;
    }

    expect(game.state.phase).toBe('over');
    expect(game.state.deadReason).toBe('wall');
  });

  it('menabrak badan sendiri mengakhiri ronde', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    game.state.cells = [
      { x: 10, y: 7 },
      { x: 9, y: 7 },
      { x: 8, y: 7 },
      { x: 8, y: 8 },
      { x: 9, y: 8 },
      { x: 10, y: 8 },
    ];
    game.state.prev = game.state.cells.map((cell) => ({ ...cell }));
    game.state.dir = { x: -1, y: 0 };
    game.state.foods = [makeFood(0, 0)];

    game.update(135, 135);

    expect(game.state.phase).toBe('over');
    expect(game.state.deadReason).toBe('self');
  });

  it('ekor yang akan pergi bukan tabrakan', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    game.state.cells = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
    ];
    game.state.prev = game.state.cells.map((cell) => ({ ...cell }));
    game.state.dir = { x: 0, y: 1 };
    game.state.grow = 0;
    game.state.foods = [makeFood(0, 0)];

    game.update(135, 135);

    expect(game.state.phase).toBe('playing');
  });

  it('racun memotong badan tetapi tidak di bawah panjang minimum', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    const head = game.state.cells[0];
    game.state.foods = [makeFood(head.x + 1, head.y, { kind: 'poison', grow: -1, score: 0 })];

    game.update(135, 135);

    expect(game.state.cells.length).toBeGreaterThanOrEqual(3);
    expect(game.state.score).toBe(0);
  });
});

describe('setGrid saat ronde berjalan', () => {
  it('menukar koordinat tanpa mengulang ronde', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    const before = game.state.cells.map((cell) => ({ ...cell }));
    const scoreBefore = game.state.score;

    expect(game.setGrid(15, 21)).toBe(true);

    expect(game.state.phase).toBe('playing');
    expect(game.state.score).toBe(scoreBefore);
    expect(game.state.cells.length).toBe(before.length);
    for (const [index, cell] of game.state.cells.entries()) {
      expect(cell).toEqual({ x: before[index].y, y: before[index].x });
      expect(cell.x).toBeLessThan(15);
      expect(cell.y).toBeLessThan(21);
    }
    expect(game.state.dir).toEqual({ x: 0, y: 1 });
  });

  it('dua kali transposisi mengembalikan posisi semula', () => {
    const game = createGame(() => 0.5);
    game.start(0);
    const before = game.state.cells.map((cell) => ({ ...cell }));

    game.setGrid(15, 21);
    game.setGrid(21, 15);

    expect(game.state.cells).toEqual(before);
    expect(game.state.dir).toEqual({ x: 1, y: 0 });
  });

  it('ukuran yang bukan pertukaran tepat mengulang ronde', () => {
    const game = createGame(() => 0.5);
    game.start(0);

    game.setGrid(10, 10);

    expect(game.state.phase).toBe('idle');
    expect(game.state.cells).toEqual([]);
  });
});
