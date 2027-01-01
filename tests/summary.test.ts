import { describe, expect, it } from 'vitest';
import * as summaries from '../src/lib/summary';
import { getGames } from '../src/lib/catalog';

it('separates historical release plans from predictions in a story', () => {
  expect(summaries.releaseContext?.('hotline-miami','id')).toBeUndefined();
  expect(summaries.releaseContext?.('fifa-22','id')).toBe('main');
  expect(summaries.releaseContext?.('fifa-22','en')).toBeUndefined();
  expect(summaries.releaseContext?.('doom-1993','id')).toBe('related');
  expect(summaries.releaseContext('the-wolf-among-us','en')).toBe('related');
  expect(summaries.releaseContext('hollow-knight-silksong','id')).toBeUndefined();
});

it('avoids reporting a placeholder day or a disputed date as an exact release', () => {
  const bySlug = (slug:string) => getGames().find(g => g.slug === slug)!;
  expect(summaries.recordedDay?.(bySlug('wordle'))).toBeNull();
  expect(summaries.recordedDay(bySlug('animal-crossing'))).toBeNull();
  expect(summaries.recordedDay(bySlug('snake'))).toBeNull();
  expect(summaries.recordedDay(bySlug('crusader-kings-iii'))).toBe('2020-09-01');
  expect(summaries.recordedDay(bySlug('nethack'))).toBe('1987-07-28');
});

it('keeps the official game name and disambiguates every browser title', () => {
  const titles=getGames().map(g=>summaries.gameTitle?.(g));
  expect(new Set(titles).size).toBe(getGames().length);
  expect(titles).toContain('Doom (1993)');
  expect(titles).toContain('Sonic the Hedgehog (1991, Sega Genesis)');
});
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
