/**
 * Logika filter/sort murni tanpa dataset. Dipakai `catalog.ts` (server) dan
 * skrip katalog (browser) supaya perilaku filter tidak pernah berbeda.
 */

import { THEME_UNRECORDED, type Facets, type FilterState, type SortKey } from './filter-types';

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

const aliases = new Map([
  ['Microsoft Windows', 'Windows'], ['PlayStation', 'PS1'],
  ['PlayStation 2', 'PS2'], ['PlayStation 3', 'PS3'], ['PlayStation 4', 'PS4'],
  ['PlayStation 5', 'PS5'], ['PlayStation Portable', 'PSP'], ['PlayStation Vita', 'PS Vita'],
]);
const platforms = new Map([...aliases].flatMap(([name, short]) =>
  [name, short].map(label => [normalizeText(label), name] as const)));

export function canonicalPlatform(value: string): string {
  return platforms.get(normalizeText(value)) ?? value.trim();
}

export interface IndexEntry {
  s: string; n: string; y: number; g: string[]; t: string[]; p: string[];
  i?: string; w?: number; h?: number;
}

export function validEntries(value: unknown, expectedCount?: number): value is IndexEntry[] {
  if (!Array.isArray(value) || !value.length || (expectedCount !== undefined && value.length !== expectedCount)) return false;
  if (new Set(value.map(row => row?.s)).size !== value.length) return false;
  return value.every(row =>
    row && typeof row.s === 'string' && /^[a-z0-9-]+$/.test(row.s) &&
    typeof row.n === 'string' && row.n.trim() && Number.isInteger(row.y) &&
    [row.g, row.t, row.p].every(list => Array.isArray(list) && list.every(v => typeof v === 'string')) &&
    (row.i === undefined || (typeof row.i === 'string' && /^\/(?!\/)/.test(row.i) &&
      Number.isInteger(row.w) && Number.isInteger(row.h))));
}

export function platformMatches(value: string, query: string, prefix = false): boolean {
  const q = normalizeText(query);
  return [value, aliases.get(value) ?? ''].some(label =>
    prefix ? normalizeText(label).startsWith(q) : normalizeText(label).includes(q));
}

export function categorySuggestions(query: string, facets: Facets) {
  const q = normalizeText(query);
  const suggestions: {kind: 'g'|'t'|'p'; value: string}[] = [];
  if (q.length < 2) return suggestions;
  for (const [kind, values] of [['g',facets.genres], ['t',facets.themes], ['p',facets.platforms]] as const) {
    for (const {value} of values) {
      if (value !== THEME_UNRECORDED && (kind === 'p' ? platformMatches(value,q,true) : normalizeText(value).startsWith(q))) {
        suggestions.push({kind,value});
      }
    }
  }
  return suggestions.slice(0, 5);
}

export function primaryGenre(genres: string[], query: string, selected: string[] = []) {
  const q = normalizeText(query);
  return genres.find(g => normalizeText(g) === q) ?? genres.find(g => selected.includes(g)) ?? genres[0];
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
  const platform = platforms.get(q);
  if (platform && game.platforms.includes(platform)) return true;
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
