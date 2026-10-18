import { describe, expect, it } from 'vitest';
import {
  clamp,
  formatTime,
  readStoredBest,
  safeStorageGet,
  safeStorageSet,
} from '../src/games/engine';
import { SNAKE_FOOD_PER_LEVEL, SNAKE_GRID, snakeLevel, snakeScore, snakeStepMs } from '../src/games/snake';
import {
  BREAKOUT_LEVELS,
  BREAKOUT_LIVES,
  breakoutBallSpeed,
  breakoutBrickPoints,
  breakoutClearBonus,
} from '../src/games/breakout';
import { MEMORY_PAIRS, memoryScore } from '../src/games/memory';

describe('formatTime', () => {
  it('memformat detik menjadi mm:ss', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(42)).toBe('00:42');
    expect(formatTime(62)).toBe('01:02');
    expect(formatTime(600)).toBe('10:00');
    expect(formatTime(59.9)).toBe('00:59');
  });

  it('aman untuk input tidak valid', () => {
    expect(formatTime(-5)).toBe('00:00');
    expect(formatTime(Number.NaN)).toBe('00:00');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('00:00');
  });
});

describe('safeStorage', () => {
  it('tidak melempar ketika storage tidak tersedia (fallback null/false)', () => {
    expect(safeStorageGet('gamein.snake.best')).toBeNull();
    expect(safeStorageSet('gamein.snake.best', '120')).toBe(false);
    expect(readStoredBest('gamein.snake.best')).toBe(0);
  });
});

describe('clamp', () => {
  it('menjepit nilai ke rentang', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('snakeLevel', () => {
  it('naik tiap 5 makanan', () => {
    expect(snakeLevel(0)).toBe(1);
    expect(snakeLevel(4)).toBe(1);
    expect(snakeLevel(5)).toBe(2);
    expect(snakeLevel(9)).toBe(2);
    expect(snakeLevel(10)).toBe(3);
    expect(snakeLevel(-3)).toBe(1);
  });
});

describe('snakeScore', () => {
  it('mengikuti sigma 10 x level per makanan', () => {
    expect(snakeScore(0, 1)).toBe(0);
    expect(snakeScore(1, 1)).toBe(10);
    expect(snakeScore(4, 1)).toBe(40);
    expect(snakeScore(5, 1)).toBe(50);
    expect(snakeScore(5, 2)).toBe(50);
    expect(snakeScore(6, 2)).toBe(70);
    expect(snakeScore(10, 3)).toBe(150);
    expect(snakeScore(15, 4)).toBe(300);
  });

  it('makanan pada kelompok belum penuh tidak melebihi level saat itu', () => {
    expect(snakeScore(2, 5)).toBe(20);
  });
});

describe('snakeStepMs', () => {
  it('max(60, 180 - (level-1) x 24)', () => {
    expect(snakeStepMs(1)).toBe(180);
    expect(snakeStepMs(2)).toBe(156);
    expect(snakeStepMs(5)).toBe(84);
    expect(snakeStepMs(6)).toBe(60);
    expect(snakeStepMs(12)).toBe(60);
  });
});

describe('konstanta snake', () => {
  it('grid 24 x 24 dan 5 makanan per level', () => {
    expect(SNAKE_GRID).toBe(24);
    expect(SNAKE_FOOD_PER_LEVEL).toBe(5);
  });
});

describe('breakout', () => {
  it('bata bernilai 1 x level', () => {
    expect(breakoutBrickPoints(1)).toBe(1);
    expect(breakoutBrickPoints(3)).toBe(3);
    expect(breakoutBrickPoints(5)).toBe(5);
  });

  it('bonus level bersih 100', () => {
    expect(breakoutClearBonus()).toBe(100);
  });

  it('bola 300 px/s, +12% per level', () => {
    expect(breakoutBallSpeed(1)).toBe(300);
    expect(breakoutBallSpeed(2)).toBeCloseTo(336, 5);
    expect(breakoutBallSpeed(5)).toBeCloseTo(300 * 1.12 ** 4, 5);
  });

  it('5 level dan 3 nyawa', () => {
    expect(BREAKOUT_LEVELS).toBe(5);
    expect(BREAKOUT_LIVES).toBe(3);
  });
});

describe('memoryScore', () => {
  it('10000 - moves x 80 - detik x 20', () => {
    expect(memoryScore(0, 0)).toBe(10000);
    expect(memoryScore(10, 30)).toBe(8600);
    expect(memoryScore(8, 60)).toBe(8160);
  });

  it('minimum 0, bukan negatif', () => {
    expect(memoryScore(200, 100)).toBe(0);
    expect(memoryScore(1000, 1000)).toBe(0);
  });

  it('input negatif dianggap 0', () => {
    expect(memoryScore(-3, -9)).toBe(10000);
  });

  it('8 pasang kartu', () => {
    expect(MEMORY_PAIRS).toBe(8);
  });
});
