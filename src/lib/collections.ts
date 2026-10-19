import { computeFacets, getGames, sortGames, type Game } from './catalog';
import { decadeLabel, type Lang } from '../i18n';

/**
 * Collection dimensions surfaced in the UI.
 *
 * `themes` is deliberately absent: 1,042 of 1,496 records have no theme, and the
 * remaining labels overlap the genre vocabulary (`Horror`, `Sports`) or are not
 * genres at all (`Inclusive`). The field stays in the dataset so a future
 * taxonomy can reuse it, but it is not a navigation dimension.
 */
export type Dimension = 'dekade' | 'genre' | 'platform';

export const DIMENSIONS: Dimension[] = ['dekade', 'genre', 'platform'];

export interface CollectionValue {
  /** Segmen URL. */
  id: string;
  /** Label tampilan. */
  label: string;
  /** Nilai facet dasar. */
  value: string;
  count: number;
}

/** Slug URL dari nilai facet (lowercase, spasi -> dash). */
export function slugifyValue(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function platformLabel(value: string): string {
  return value.replace('Microsoft ', '');
}

export function collectionValues(lang: Lang, dimension: Dimension): CollectionValue[] {
  const facets = computeFacets(getGames());
  if (dimension === 'dekade') {
    return facets.decades.map((facet) => ({
      id: String(facet.decade),
      label: decadeLabel(lang, facet.decade),
      value: String(facet.decade),
      count: facet.count,
    }));
  }
  if (dimension === 'genre') {
    return facets.genres.map((facet) => ({
      id: slugifyValue(facet.value),
      label: facet.value,
      value: facet.value,
      count: facet.count,
    }));
  }
  return facets.platforms.map((facet) => ({
    id: slugifyValue(facet.value),
    label: platformLabel(facet.value),
    value: facet.value,
    count: facet.count,
  }));
}

export function gamesForValue(games: Game[], dimension: Dimension, value: string): Game[] {
  return games.filter((game) => {
    if (dimension === 'dekade') {
      return Math.floor(game.year / 10) * 10 === Number(value);
    }
    if (dimension === 'genre') return game.genres.includes(value);
    return game.platforms.includes(value);
  });
}

export interface NextSuggestion {
  kind: 'collection' | 'catalog';
  dimension?: Dimension;
  value?: string;
}

/** Saran lanjutan setelah satu nilai koleksi: dekade -> dekade berikutnya (melingkar), genre/platform -> katalog. */
export function nextSuggestion(
  dimension: Dimension,
  value: string,
  _filtered: Game[],
): NextSuggestion {
  if (dimension === 'dekade') {
    const decade = Number(value);
    const next = decade >= 2020 ? 1950 : decade + 10;
    return { kind: 'collection', dimension: 'dekade', value: String(next) };
  }
  return { kind: 'catalog' };
}

export function sortedGamesForValue(games: Game[], dimension: Dimension, value: string): Game[] {
  return sortGames(gamesForValue(games, dimension, value), 'lama');
}
