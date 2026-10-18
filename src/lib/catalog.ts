import raw from '../../data/fixtures/catalog-21.json';

export interface SourceRef {
  kind: string;
  id?: string;
  url: string;
  retrievedAt?: string;
}

export interface Game {
  id: string;
  name: string;
  slug: string;
  description: string;
  genres: string[];
  themes: string[];
  platforms: string[];
  developers: string[];
  publishers: string[];
  series: string[];
  firstRelease: string | null;
  year: number;
  steamAppId?: number;
  sources: SourceRef[];
}

/** Nilai khusus filter tema: record yang tidak punya tema tercatat. */
export const THEME_UNRECORDED = 'tidak-tercatat';

const games: Game[] = raw as Game[];

export function getGames(): Game[] {
  return games;
}

export function getGameBySlug(slug: string): Game | undefined {
  return games.find((game) => game.slug === slug);
}

/** Normalisasi pencarian: case-insensitive dan mengabaikan diakritik. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}

export function searchGames(list: Game[], query: string): Game[] {
  const q = normalizeText(query);
  if (!q) return list;
  return list.filter((game) => normalizeText(game.name).includes(q));
}

export interface FilterState {
  q: string;
  /** Genre terpilih (OR di dalam dimensi). */
  g: string[];
  /** Tema terpilih; `THEME_UNRECORDED` berarti record tanpa tema. */
  t: string[];
  /** Platform terpilih (OR di dalam dimensi). */
  p: string[];
  /** Tahun minimum, inklusif. */
  dari?: number;
  /** Tahun maksimum, inklusif. */
  sampai?: number;
  /** Urutan hasil; `baru` = tahun terbaru lebih dulu. */
  urut: 'baru' | 'lama' | 'judul';
}

export const EMPTY_FILTER: FilterState = { q: '', g: [], t: [], p: [], urut: 'baru' };

export type SortKey = FilterState['urut'];

export function sortGames(list: Game[], sort: SortKey): Game[] {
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

function matchAny(values: string[], selected: string[]): boolean {
  if (selected.length === 0) return true;
  return selected.some((value) => values.includes(value));
}

export function filterGames(list: Game[], filter: FilterState): Game[] {
  return searchGames(list, filter.q).filter((game) => {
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
  });
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface DecadeFacet {
  decade: number;
  count: number;
}

export interface Facets {
  genres: FacetValue[];
  themes: FacetValue[];
  platforms: FacetValue[];
  decades: DecadeFacet[];
}

function countValues(list: Game[], pick: (game: Game) => string[]): FacetValue[] {
  const map = new Map<string, number>();
  for (const game of list) {
    for (const value of pick(game)) {
      map.set(value, (map.get(value) ?? 0) + 1);
    }
  }
  return [...map.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export function computeFacets(list: Game[]): Facets {
  const decades = new Map<number, number>();
  for (const game of list) {
    const decade = decadeOf(game.year);
    decades.set(decade, (decades.get(decade) ?? 0) + 1);
  }
  return {
    genres: countValues(list, (game) => game.genres),
    themes: countValues(list, (game) => (game.themes.length === 0 ? [THEME_UNRECORDED] : game.themes)),
    platforms: countValues(list, (game) => game.platforms),
    decades: [...decades.entries()]
      .map(([decade, count]) => ({ decade, count }))
      .sort((a, b) => a.decade - b.decade),
  };
}

export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

export const ERA_DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] as const;

/** Token warna era untuk art kartu; di-clamp ke rentang era yang ada. */
export function eraTokenOf(year: number): `era-${number}` {
  const first = ERA_DECADES[0];
  const last = ERA_DECADES[ERA_DECADES.length - 1];
  const clamped = Math.min(Math.max(decadeOf(year), first), last);
  return `era-${clamped}`;
}

export type NoResultCause = 'query' | 'filters';

/** Menjelaskan kenapa hasil kosong; dipakai empty state. */
export function explainNoResults(filter: FilterState): { causes: NoResultCause[] } {
  const causes: NoResultCause[] = [];
  if (filter.q) causes.push('query');
  if (
    filter.g.length > 0 ||
    filter.t.length > 0 ||
    filter.p.length > 0 ||
    filter.dari !== undefined ||
    filter.sampai !== undefined
  ) {
    causes.push('filters');
  }
  return { causes };
}

export type DetailFieldKey =
  | 'genres'
  | 'themes'
  | 'platforms'
  | 'developers'
  | 'publishers'
  | 'series'
  | 'firstRelease';

export interface DetailField {
  key: DetailFieldKey;
  values: string[];
}

/** Field detail yang benar-benar terisi; field kosong tidak dirender. */
export function visibleDetailFields(game: Game): DetailField[] {
  const rows: DetailField[] = [];
  const add = (key: DetailFieldKey, values: string[]) => {
    if (values.length > 0) rows.push({ key, values });
  };
  add('genres', game.genres);
  add('themes', game.themes);
  add('platforms', game.platforms);
  add('developers', game.developers);
  add('publishers', game.publishers);
  add('series', game.series);
  if (game.firstRelease) add('firstRelease', [game.firstRelease]);
  return rows;
}
