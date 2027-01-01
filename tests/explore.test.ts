import { expect, it } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { matchesFilter } from '../src/lib/filter-core';
import { EMPTY_FILTER } from '../src/lib/filter-types';
import { scenes, editorialPicks, sceneLinks } from '../src/lib/scenes';
const games = getGames();
it('keeps the eight era images aligned with their games and focal points', () => {
  expect(scenes).toHaveLength(8);
  for (const [i, scene] of scenes.entries()) {
    expect(Math.floor(scene.game.year / 10)).toBe(195 + i);
    expect(scene.focus).toMatch(/^\d+% \d+%$/);
  }
});
for (const lang of ['id', 'en'] as const) {
  it(`gives a distinct reason for each of the four picks in ${lang}`, () => {
    const picks = editorialPicks(lang);
    expect(picks.map(p => p.game.slug)).toEqual(['spacewar', 'minesweeper', 'crusader-kings-iii', 'tennis-for-two']);
    expect(new Set(picks.map(p => p.reason)).size).toBe(4);
    for (const pick of picks) expect(pick.reason.length).toBeGreaterThan(25);
  });
  it(`prioritises the matching story and game without inventing era links in ${lang}`, () => {
    const stories = [
      {story: 'nethack', relatedGames: ['nethack'], status: 'draf'},
      {story: 'galaga', relatedGames: ['galaga'], status: 'draf'},
    ];
    expect(sceneLinks(lang, scenes[3], stories).read).toBe(`/${lang}/baca/galaga/`);
    expect(sceneLinks(lang, scenes[2], stories).play).toBe(`/${lang}/arcade/breakout/`);
    expect(sceneLinks(lang, scenes[7], stories)).toMatchObject({read: `/${lang}/baca`, play:`/${lang}/arcade`});
    expect(sceneLinks(lang, scenes[3], []).read).toBeNull();
  });
}
for (const [q,n] of Object.entries({'1950':2,'1990-an':227,'1990s':227,Puzzle:80,Shooter:323,'Sci-Fi':210,'Java Platform, Micro Edition':8,Pokemon:14,Mario:67})) {
  it(`finds ${q}`,()=>expect(games.filter(g=>matchesFilter(g,{...EMPTY_FILTER,q}))).toHaveLength(n));
}
it('keeps exact years and numeric titles',()=>{
  expect(matchesFilter({...games[0],name:'2048'}, {...EMPTY_FILTER,q:'2048'})).toBe(true);
  expect(matchesFilter({...games[0],year:1992}, {...EMPTY_FILTER,q:'1990'})).toBe(false);
});
