// Katalog memakai dataset penuh (1.496 record). Fixture 21 record tetap ada di
// `data/fixtures/catalog-21.json` untuk unit test dan laporan fase 0, tetapi
// bukan lagi sumber yang dipakai situs.
import raw from '../../data/enriched/games.json';
import { decadeOf } from './era';
import {
  THEME_UNRECORDED,
  type FacetValue,
  type Facets,
  type FilterState,
  type SortKey,
} from './filter-types';
import { matchesFilter, normalizeText, sortBy } from './filter-core';
export {
  EMPTY_FILTER,
  THEME_UNRECORDED,
  type DecadeFacet,
  type FacetValue,
  type Facets,
  type FilterState,
  type SortKey,
} from './filter-types';

export interface SourceRef {
  kind: string;
  id?: string;
  url: string;
  retrievedAt?: string;
  /** `live` when fetched during the run, `offline-snapshot` when served from cache. */
  retrievalMode?: string;
  license?: string;
  lang?: string;
  note?: string;
}

/** Provenance for one quoted Wikipedia lead section. */
export interface SummarySource {
  title: string;
  url: string;
  lang: string;
  license: string;
  retrievedAt: string;
}

export interface SummaryBundle {
  text: string;
  /** True when the quoted text was shortened, which CC BY-SA 4.0 requires disclosing. */
  truncated: boolean;
  source: SummarySource;
}

export type SummaryLang = 'en' | 'id';

export type SummaryMap = Partial<Record<SummaryLang, SummaryBundle>>;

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
  /** Wikipedia lead sections per language, when a trustworthy article exists. */
  summaries?: SummaryMap;
}

/** Nilai khusus filter tema didefinisikan di `filter-types.ts` dan di-re-export di atas. */

const ARRAY_FIELDS = [
  'genres',
  'themes',
  'platforms',
  'developers',
  'publishers',
  'series',
] as const;

/**
 * Normalise a record from the dataset into the `Game` shape.
 *
 * The curated fixture always writes empty arrays, but the generated dataset
 * omits a field entirely when it has no values (298 records have no `series`).
 * Reading such a record as `Game` would leave `undefined` where the code
 * expects an array, so every list is filled in here once instead of guarding
 * at each of the dozen call sites.
 */
function normalizeGame(record: Record<string, unknown>): Game {
  const game = { ...record } as unknown as Game;
  for (const field of ARRAY_FIELDS) {
    const value = record[field];
    game[field] = Array.isArray(value) ? (value as string[]) : [];
  }
  game.sources = Array.isArray(record.sources) ? (record.sources as SourceRef[]) : [];
  game.firstRelease = (record.firstRelease as string | null | undefined) ?? null;
  return game;
}

const games: Game[] = (raw as Record<string, unknown>[]).map(normalizeGame);

export function getGames(): Game[] {
  return games;
}

export function getGameBySlug(slug: string): Game | undefined {
  return games.find((game) => game.slug === slug);
}

/** Normalisasi pencarian: case-insensitive dan mengabaikan diakritik. */
export { normalizeText } from './filter-core';

export function searchGames(list: Game[], query: string): Game[] {
  const q = normalizeText(query);
  if (!q) return list;
  return list.filter((game) => normalizeText(game.name).includes(q));
}

export function sortGames(list: Game[], sort: SortKey): Game[] {
  return sortBy(list, sort);
}

export function filterGames(list: Game[], filter: FilterState): Game[] {
  return list.filter((game) => matchesFilter(game, filter));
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

/* Logika era tinggal di modul murni `era.ts` agar renderer kartu di browser
   tidak ikut mengimpor dataset. Re-export menjaga API lama tetap berlaku. */
export { ERA_DECADES, decadeOf, eraTokenOf } from './era';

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
  add('platforms', game.platforms);
  add('developers', game.developers);
  add('publishers', game.publishers);
  add('series', game.series);
  if (game.firstRelease) add('firstRelease', [game.firstRelease]);
  return rows;
}
