/**
 * Logika filter/sort murni tanpa dataset. Dipakai `catalog.ts` (server) dan
 * skrip katalog (browser) supaya perilaku filter tidak pernah berbeda.
 */

import { THEME_UNRECORDED, type FilterState, type SortKey } from './filter-types';

export interface FilterableGame {
  name: string;
  year: number;
  genres: string[];
  themes: string[];
  platforms: string[];
}

/** Normalisasi pencarian: case-insensitive dan mengabaikan diakritik. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}

function matchAny(values: string[], selected: string[]): boolean {
  if (selected.length === 0) return true;
  return selected.some((value) => values.includes(value));
}

export function matchesQuery(game: FilterableGame, query: string): boolean {
  const q = normalizeText(query);
  if (!q || normalizeText(game.name).includes(q) || String(game.year) === q) return true;
  const era = /^(\d{3}0)(?:-?an|s)$/.exec(q);
  // The catalogue starts in 1952. A search for its opening decade has no exact year.
  if (era || q === '1950') return Math.floor(game.year / 10) * 10 === Number(era?.[1] ?? q);
  return [game.genres, game.themes, game.platforms].some(values =>
    values.some(value => normalizeText(value) === q));
}

export function matchesFilter(game: FilterableGame, filter: FilterState): boolean {
  if (filter.q && !matchesQuery(game, filter.q)) return false;
  if (!matchAny(game.genres, filter.g)) return false;
  if (
    filter.t.length > 0 &&
    !filter.t.some((value) =>
      value === THEME_UNRECORDED ? game.themes.length === 0 : game.themes.includes(value),
    )
  ) {
    return false;
  }
  if (!matchAny(game.platforms, filter.p)) return false;
  if (filter.dari !== undefined && game.year < filter.dari) return false;
  if (filter.sampai !== undefined && game.year > filter.sampai) return false;
  return true;
}

export function sortBy<T extends { name: string; year: number }>(list: T[], sort: SortKey): T[] {
  const sorted = [...list];
  if (sort === 'judul') {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === 'lama') {
    sorted.sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  } else {
    sorted.sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
  }
  return sorted;
}

/** Apakah ada filter aktif (selain query dan urutan). */
export function hasActiveFilters(filter: FilterState): boolean {
  return (
    filter.g.length > 0 ||
    filter.t.length > 0 ||
    filter.p.length > 0 ||
    filter.dari !== undefined ||
    filter.sampai !== undefined
  );
}
