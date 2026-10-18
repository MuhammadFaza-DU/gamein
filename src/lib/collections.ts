import { THEME_UNRECORDED, computeFacets, getGames, sortGames, type Game } from './catalog';
import { decadeLabel, t, type Lang } from '../i18n';

export type Dimension = 'dekade' | 'genre' | 'tema' | 'platform';

export const DIMENSIONS: Dimension[] = ['dekade', 'genre', 'tema', 'platform'];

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
  if (dimension === 'tema') {
    return facets.themes.map((facet) => ({
      id: slugifyValue(facet.value),
      label: facet.value === THEME_UNRECORDED ? t(lang, 'catalog.themeUnrecorded') : facet.value,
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
    if (dimension === 'tema') {
      return value === THEME_UNRECORDED ? game.themes.length === 0 : game.themes.includes(value);
    }
    return game.platforms.includes(value);
  });
}

export interface NextSuggestion {
  kind: 'collection' | 'catalog';
  dimension?: Dimension;
  value?: string;
}

function topValue(games: Game[], dimension: Dimension): string | null {
  const counts = new Map<string, number>();
  for (const game of games) {
    const values =
      dimension === 'genre'
        ? game.genres
        : dimension === 'tema'
          ? game.themes
          : dimension === 'platform'
            ? game.platforms
            : [];
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount || (count === bestCount && best !== null && value.localeCompare(best) < 0)) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

/** Saran lanjutan setelah satu nilai koleksi: dekade -> dekade berikutnya (melingkar), genre <-> tema, platform -> katalog. */
export function nextSuggestion(
  dimension: Dimension,
  value: string,
  filtered: Game[],
): NextSuggestion {
  if (dimension === 'dekade') {
    const decade = Number(value);
    const next = decade >= 2020 ? 1950 : decade + 10;
    return { kind: 'collection', dimension: 'dekade', value: String(next) };
  }
  if (dimension === 'genre') {
    const theme = topValue(filtered, 'tema');
    return theme ? { kind: 'collection', dimension: 'tema', value: theme } : { kind: 'catalog' };
  }
  if (dimension === 'tema') {
    const genre = topValue(filtered, 'genre');
    return genre ? { kind: 'collection', dimension: 'genre', value: genre } : { kind: 'catalog' };
  }
  return { kind: 'catalog' };
}

export function sortedGamesForValue(games: Game[], dimension: Dimension, value: string): Game[] {
  return sortGames(gamesForValue(games, dimension, value), 'lama');
}
