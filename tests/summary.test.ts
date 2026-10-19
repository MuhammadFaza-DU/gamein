import { describe, expect, it } from 'vitest';
import { resolveSummary } from '../src/lib/summary';
import type { SummaryBundle } from '../src/lib/catalog';

function bundle(text: string, lang = 'en'): SummaryBundle {
  return {
    text,
    truncated: false,
    source: {
      title: 'Pong',
      url: `https://${lang}.wikipedia.org/wiki/Pong`,
      lang,
      license: 'CC BY-SA 4.0',
      retrievedAt: '2026-10-19',
    },
  };
}

describe('resolveSummary', () => {
  it('memakai ringkasan sesuai bahasa halaman', () => {
    const resolved = resolveSummary(
      { en: bundle('Pong is a game.', 'en'), id: bundle('Pong adalah permainan.', 'id') },
      'id',
    );
    expect(resolved?.lang).toBe('id');
    expect(resolved?.fallback).toBe(false);
    expect(resolved?.bundle.text).toBe('Pong adalah permainan.');
  });

  it('jatuh ke bahasa lain dan menandainya sebagai fallback', () => {
    const resolved = resolveSummary({ en: bundle('Pong is a game.') }, 'id');
    expect(resolved?.lang).toBe('en');
    expect(resolved?.fallback).toBe(true);
  });

  it('fallback juga berlaku ke arah sebaliknya (halaman EN tanpa artikel EN)', () => {
    const resolved = resolveSummary({ id: bundle('Pong adalah permainan.', 'id') }, 'en');
    expect(resolved?.lang).toBe('id');
    expect(resolved?.fallback).toBe(true);
  });

  it('tidak menganggap teks kosong sebagai ringkasan', () => {
    const resolved = resolveSummary({ id: bundle('   ', 'id'), en: bundle('Pong is a game.') }, 'id');
    expect(resolved?.lang).toBe('en');
    expect(resolved?.fallback).toBe(true);
  });

  it('mengembalikan null bila tidak ada ringkasan sama sekali', () => {
    expect(resolveSummary(undefined, 'id')).toBeNull();
    expect(resolveSummary({}, 'id')).toBeNull();
  });

  it('tidak pernah menerjemahkan: teks yang dikembalikan identik dengan sumber', () => {
    const source = bundle('Pong is a game.');
    const resolved = resolveSummary({ en: source }, 'id');
    expect(resolved?.bundle.text).toBe(source.text);
  });
});
