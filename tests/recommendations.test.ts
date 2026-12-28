import { it, expect } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { recommendations } from '../src/lib/recommendations';

it('selects up to four distinct other decades with genuine connections',()=>{
  const games=getGames(), seen=new Map<string,number>();
  for(const game of games){
    const picks=recommendations(game,games);
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.length).toBeLessThanOrEqual(4);
    expect(new Set([game,...picks.map(p=>p.game)].map(g=>Math.floor(g.year/10))).size).toBe(1+picks.length);
    for (const pick of picks) {
      expect((['series','genres','themes','platforms'] as const).some(key =>
        game[key].includes(pick.reason) && pick.game[key].includes(pick.reason))).toBe(true);
    }
    for(const p of picks) seen.set(p.game.slug,(seen.get(p.game.slug)??0)+1);
  }
  expect(seen.size).toBeGreaterThanOrEqual(150);
  expect(Math.max(...seen.values())).toBeLessThanOrEqual(games.length*.2);
});

it('never fills empty slots with games unrelated to the source',()=>{
  const games=getGames();
  const isolated={...games[0],series:[],genres:[],themes:[],platforms:[]};
  expect(recommendations(isolated,games).length).toBe(0);
});
