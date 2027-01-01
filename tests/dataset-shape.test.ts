import { describe, expect, it } from 'vitest';
import { computeFacets, getGames, visibleDetailFields } from '../src/lib/catalog';
import raw from '../data/enriched/games.json';

describe('normalisasi record', () => {
  it('keeps the PlayStation adaptation separate and preserves the 1976 Snake entry', () => {
    const games = getGames();
    expect(games).toHaveLength(1496);
    const hp = games.find(g => g.id === 'Q719960')!;
    expect(hp.platforms).toEqual(['PlayStation']);
    expect(hp.developers).toEqual(['Argonaut Games']);
    expect(hp.summaries?.en?.text).toContain('for the PlayStation.');
    expect(games.find(g => g.slug === 'snake')?.summaries?.en).toBeUndefined();
    expect(games.find(g => g.id === 'Q7798922')?.name).toBe('SimCity');
    for (const game of games) {
      for (const [lang, quote] of Object.entries(game.summaries ?? {})) {
        expect(game.sources.some(s => s.lang === lang && s.url === quote.source.url &&
          s.retrievedAt === quote.source.retrievedAt), `${game.slug}/${lang}`).toBe(true);
      }
    }
  });
  it('setiap field daftar selalu berupa array', () => {
    for (const game of getGames()) {
      for (const field of ['genres', 'themes', 'platforms', 'developers', 'publishers', 'series'] as const) {
        expect(Array.isArray(game[field]), `${game.slug}.${field}`).toBe(true);
      }
      expect(Array.isArray(game.sources), `${game.slug}.sources`).toBe(true);
    }
  });

  it('firstRelease kosong menjadi null, bukan undefined', () => {
    for (const game of getGames()) {
      expect(game.firstRelease === null || typeof game.firstRelease === 'string').toBe(true);
    }
  });

  it('dataset tidak kehilangan record', () => {
    expect(getGames()).toHaveLength(raw.length);
  });

  it('facet tetap bisa dihitung', () => {
    const facets = computeFacets(getGames());
    expect(facets.genres.length).toBeGreaterThan(0);
    expect(facets.platforms.length).toBeGreaterThan(0);
    expect(facets.decades.length).toBeGreaterThan(0);
  });

  it('visibleDetailFields tidak pernah menghasilkan nilai kosong', () => {
    for (const game of getGames()) {
      for (const row of visibleDetailFields(game)) {
        expect(row.values.length, `${game.slug}.${row.key}`).toBeGreaterThan(0);
      }
    }
  });
});
