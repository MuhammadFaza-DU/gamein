import { expect, it } from 'vitest';
import { getGames, computeFacets } from '../src/lib/catalog';
import { canonicalPlatform, categorySuggestions, matchesQuery, platformMatches, primaryGenre } from '../src/lib/filter-core';
import { editionLabel } from '../src/lib/card-markup';
import { parseFilter, recoverFilter } from '../src/lib/filter-url';

const games = getGames();
const facets = computeFacets(games);
const results = (q: string) => games.filter(game => matchesQuery(game, q));

it.each([['Windows', 'Microsoft Windows', 1033], ['PS4', 'PlayStation 4', 376]] as const)(
  'alias %s matches the same games, directory and URL as %s', (alias, name, count) => {
    const slugs = results(alias).map(g => g.slug);
    expect(slugs).toHaveLength(count);
    expect(slugs).toEqual(results(name).map(g => g.slug));
    expect(canonicalPlatform(alias.toLowerCase())).toBe(name);
    expect(platformMatches(name, alias)).toBe(true);
    const parsed = parseFilter(new URLSearchParams(`p=${alias}&p=${name}`));
    expect(recoverFilter(parsed, facets).state.p).toEqual([name]);
  });
it('suggestions use category prefixes without widening title searches', () => {
  expect(categorySuggestions('P', facets)).toEqual([]);
  expect(categorySuggestions('Puzz', facets)).toContainEqual({kind:'g', value:'Puzzle'});
  expect(categorySuggestions('ps4', facets)).toContainEqual({kind:'p', value:'PlayStation 4'});
  expect(results('Puzz').every(g => /puzz/i.test(g.name))).toBe(true);
});
it('suggestions distinguish years from decades', () => {
  expect(['1950','1990','1990-an','1990s'].map(q => results(q).length)).toEqual([2,7,227,227]);
});
it('edition labels distinguish both same-year pairs without changing names', () => {
  for (const year of [1991, 1992]) {
    const pair = games.filter(g => g.year === year && /^Sonic the Hedgehog( 2)?$/i.test(g.name));
    expect(pair.map(g => editionLabel(g.slug)).sort()).toEqual(['Game Gear / Master System', 'Sega Genesis']);
  }
});
it('genre suggestions highlight every secondary match without mutating data', () => {
  const matches = results('Puzzle');
  expect(matches).toHaveLength(80);
  expect(matches.filter(g => g.genres[0] !== 'Puzzle')).toHaveLength(17);
  for (const game of matches) {
    const before = [...game.genres];
    expect(primaryGenre(game.genres, 'puzzle')).toBe('Puzzle');
    expect(primaryGenre(game.genres, '', ['Puzzle'])).toBe('Puzzle');
    expect(game.genres).toEqual(before);
  }
});
