import { describe, expect, it } from 'vitest';
import { isEditableTarget } from '../src/games/engine';

it('game shortcuts leave focused controls alone',()=>{
  for(const tagName of ['BUTTON','A','INPUT','TEXTAREA','SELECT','SUMMARY']){
    expect(isEditableTarget({tagName} as unknown as EventTarget)).toBe(true);
  }
  expect(isEditableTarget({tagName:'DIV'} as unknown as EventTarget)).toBe(false);
});
import {
  clamp,
  formatTime,
  readStoredBest,
  safeStorageGet,
  safeStorageSet,
} from '../src/games/engine';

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
    // Node dapat menyediakan localStorage lewat getter. Jangan baca atau tulis data mesin uji.
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined });
    try {
      expect(safeStorageGet('gamein.snake.best')).toBeNull();
      expect(safeStorageSet('gamein.snake.best', '120')).toBe(false);
      expect(readStoredBest('gamein.snake.best')).toBe(0);
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});

describe('clamp', () => {
  it('menjepit nilai ke rentang', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});
