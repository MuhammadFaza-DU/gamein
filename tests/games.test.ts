import { describe, expect, it } from 'vitest';
import {
  clamp,
  formatTime,
  readStoredBest,
  safeStorageGet,
  safeStorageSet,
} from '../src/games/engine';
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
