import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTER,
  THEME_UNRECORDED,
  computeFacets,
  decadeOf,
  eraTokenOf,
  explainNoResults,
  filterGames,
  searchGames,
  sortGames,
  visibleDetailFields,
  type Game,
} from '../src/lib/catalog';
import fixture from '../data/fixtures/catalog-21.json';

/**
 * Unit test di berkas ini memakai fixture 21 record, bukan `getGames()`.
 *
 * Angka yang diperiksa (genre, platform, dekade) adalah angka terverifikasi untuk
 * fixture tersebut. Situs sendiri memakai dataset penuh 1.496 record, jadi
 * memakai `getGames()` di sini akan mengikat test ke ukuran dataset dan membuat
 * setiap penambahan data memecahkan test yang tidak ada hubungannya.
 * Kecocokan `getGames()` dengan dataset diuji di `dataset-shape.test.ts`.
 */
const games = fixture as unknown as Game[];

describe('normalizeText & searchGames', () => {
  it('case-insensitive dan diakritik pada data sintetis', () => {
    const synthetic: Game[] = [{ ...games[0], name: 'Pokémon Puzzle', slug: 'pokemon-puzzle' }];
    expect(searchGames(synthetic, 'POKEMON')).toHaveLength(1);
    expect(searchGames(synthetic, 'poké')).toHaveLength(1);
  });

  it('query kosong mengembalikan semua', () => {
    expect(searchGames(games, '   ')).toHaveLength(21);
  });

  it('menemukan judul fixture tanpa peduli kapital', () => {
    expect(searchGames(games, 'SPACEWAR!').map((g) => g.slug)).toEqual(['spacewar']);
  });
});

describe('filterGames', () => {
  it('filter genre tunggal', () => {
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['Shooter'] })).toHaveLength(4);
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['Simulation'] })).toHaveLength(3);
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['Puzzle'] })).toHaveLength(2);
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['RPG'] })).toHaveLength(2);
  });

  it('gabungan genre + tema = AND antar dimensi', () => {
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['Shooter'], t: ['Sci-Fi'] })).toHaveLength(3);
  });

  it('rentang tahun inklusif', () => {
    expect(filterGames(games, { ...EMPTY_FILTER, dari: 1990, sampai: 1999 })).toHaveLength(3);
  });

  it('tema tidak-tercatat = record tanpa tema', () => {
    expect(filterGames(games, { ...EMPTY_FILTER, t: [THEME_UNRECORDED] })).toHaveLength(15);
  });

  it('OR di dalam satu dimensi', () => {
    expect(filterGames(games, { ...EMPTY_FILTER, g: ['Puzzle', 'RPG'] })).toHaveLength(4);
  });
});

describe('computeFacets', () => {
  const facets = computeFacets(games);
  const count = (list: { value: string; count: number }[], value: string) =>
    list.find((f) => f.value === value)?.count;

  it('genre cocok angka terverifikasi', () => {
    expect(facets.genres).toHaveLength(10);
    expect(count(facets.genres, 'Shooter')).toBe(4);
    expect(count(facets.genres, 'Simulation')).toBe(3);
    expect(count(facets.genres, 'Puzzle')).toBe(2);
    expect(count(facets.genres, 'RPG')).toBe(2);
  });

  it('dekade cocok distribusi fixture', () => {
    expect(facets.decades).toEqual([
      { decade: 1950, count: 2 },
      { decade: 1960, count: 1 },
      { decade: 1970, count: 3 },
      { decade: 1980, count: 3 },
      { decade: 1990, count: 3 },
      { decade: 2000, count: 3 },
      { decade: 2010, count: 3 },
      { decade: 2020, count: 3 },
    ]);
  });

  it('platform cocok angka terverifikasi', () => {
    expect(count(facets.platforms, 'Microsoft Windows')).toBe(14);
    expect(count(facets.platforms, 'Linux')).toBe(6);
    expect(count(facets.platforms, 'Android')).toBe(5);
    expect(count(facets.platforms, 'macOS')).toBe(4);
  });

  it('tema tidak-tercatat dihitung, bukan dibuang', () => {
    expect(count(facets.themes, THEME_UNRECORDED)).toBe(15);
    expect(count(facets.themes, 'Sci-Fi')).toBe(3);
  });
});

describe('sortGames', () => {
  it('baru = tahun terbaru dulu, tie dipecah judul', () => {
    expect(sortGames(games, 'baru')[0].slug).toBe('naraka-bladepoint');
    expect(sortGames(games, 'baru')[games.length - 1].slug).toBe('oxo');
  });

  it('lama = tahun terlama dulu', () => {
    expect(sortGames(games, 'lama')[0].slug).toBe('oxo');
  });

  it('judul = A-Z', () => {
    expect(sortGames(games, 'judul')[0].slug).toBe('alien-swarm');
  });
});

describe('helpers', () => {
  it('decadeOf & eraTokenOf dengan clamp', () => {
    expect(decadeOf(1976)).toBe(1970);
    expect(eraTokenOf(1958)).toBe('era-1950');
    expect(eraTokenOf(1989)).toBe('era-1980');
    expect(eraTokenOf(2026)).toBe('era-2020');
  });

  it('explainNoResults menyebut penyebab', () => {
    expect(explainNoResults({ ...EMPTY_FILTER, q: 'zzz' }).causes).toEqual(['query']);
    expect(explainNoResults({ ...EMPTY_FILTER, g: ['RPG'] }).causes).toEqual(['filters']);
    expect(explainNoResults({ ...EMPTY_FILTER, q: 'zzz', g: ['RPG'] }).causes).toEqual([
      'query',
      'filters',
    ]);
  });

  it('visibleDetailFields tidak pernah memuat field kosong', () => {
    for (const game of games) {
      const rows = visibleDetailFields(game);
      const keys = rows.map((row) => row.key);
      for (const row of rows) expect(row.values.length).toBeGreaterThan(0);
      if (game.developers.length === 0) expect(keys).not.toContain('developers');
      if (!game.firstRelease) expect(keys).not.toContain('firstRelease');
      if (game.themes.length === 0) expect(keys).not.toContain('themes');
    }
  });
});
