import type { Game } from './catalog';

/** Prefer shared series, then genre and hardware. Keep one candidate per era. */
export function recommendations(source: Game, games: Game[]) {
  const decade = (game: Game) => Math.floor(game.year / 10);
  const best = new Map<number,{game:Game; reason:string; score:number}>();
  for (const game of games) {
    const era = decade(game);
    if (era === decade(source) || source.slug === game.slug) continue;
    const series = source.series.find(s => game.series.includes(s));
    const genre = source.genres.find(g => game.genres.includes(g));
    const platform = source.platforms.find(p => game.platforms.includes(p));
    const shared = source.themes.find(t => game.themes.includes(t));
    const reason = series ?? genre ?? platform ?? shared;
    if (!reason) continue;
    const score = (series ? 32 : 0) + (genre ? 12 : 0) + (platform ? 4 : 0)
      + (shared ? 2 : 0) - Math.abs(game.year-source.year)/100;
    if (score > (best.get(era)?.score ?? -Infinity)) {
      best.set(era,{game,score,reason});
    }
  }
  return [...best.values()].sort((a,b)=>b.score-a.score).slice(0,4);
}
