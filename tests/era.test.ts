import { expect, it } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { scenes } from '../src/lib/scenes';
import { t } from '../src/i18n';

it('semua era punya wakil yang cocok dan cerita dua bahasa',()=>{
  expect(scenes.map(s=>s.decade)).toEqual([1950,1960,1970,1980,1990,2000,2010,2020]);
  for (const {game,decade,count} of scenes) {
    const members=getGames().filter(g=>g.year>=decade && g.year<decade+10);
    expect(members).toContain(game);
    expect(count).toBe(members.length);
    for (const lang of ['id','en'] as const) expect(t(lang,`home.era${decade}`)).toMatch(/\?$/);
  }
});

it('keeps the same records and resolves outdated launch text from the cited articles',()=>{
  const games=getGames();
  expect(games).toHaveLength(1496);
  const gta=games.find(g=>g.slug==='grand-theft-auto-vi')!;
  expect(gta.summaries?.en?.text).toContain('released on 19 November 2026');
  expect(gta.summaries?.id?.text).not.toMatch(/akan dirilis/);
  expect(games.find(g=>g.slug==='doom-1993')?.firstRelease).toBe('1993-12-10');
});
