import { describe, expect, it } from 'vitest';
import { computeFacets, getGames, visibleDetailFields } from '../src/lib/catalog';
import raw from '../data/fixtures/catalog-21.json';

describe('normalisasi record', () => {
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

  it('fixture tidak kehilangan record', () => {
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
