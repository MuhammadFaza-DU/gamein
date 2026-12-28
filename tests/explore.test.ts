import { expect, it } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { matchesFilter } from '../src/lib/filter-core';
import { EMPTY_FILTER } from '../src/lib/filter-types';
const games = getGames();
for (const [q,n] of Object.entries({'1950':2,'1990-an':227,'1990s':227,Puzzle:80,Shooter:323,'Sci-Fi':209,'Java Platform, Micro Edition':8,Pokemon:14,Mario:67})) {
  it(`finds ${q}`,()=>expect(games.filter(g=>matchesFilter(g,{...EMPTY_FILTER,q}))).toHaveLength(n));
}
it('keeps exact years and numeric titles',()=>{
  expect(matchesFilter({...games[0],name:'2048'}, {...EMPTY_FILTER,q:'2048'})).toBe(true);
  expect(matchesFilter({...games[0],year:1992}, {...EMPTY_FILTER,q:'1990'})).toBe(false);
});
