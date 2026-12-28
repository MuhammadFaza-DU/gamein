import { getGameBySlug, getGames } from './catalog';

const representatives = [
  'tennis-for-two', 'spacewar', 'colossal-cave-adventure', 'galaga',
  'doom-1993', 'portal', 'journey', 'balatro',
];

export const scenes = representatives.map((slug, index) => {
  const decade = 1950 + index * 10;
  const game = getGameBySlug(slug);
  if (!game || game.year < decade || game.year >= decade + 10) throw Error(`Invalid era: ${slug}`);
  const count = getGames().filter(g => g.year >= decade && g.year < decade + 10).length;
  return { decade, game, count };
});
