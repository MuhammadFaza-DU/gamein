import { getGameBySlug, getGames } from './catalog';
import { t, type Lang } from '../i18n';
import { articleHref } from './articles';
import { navHref } from './paths';

const representatives = [
  ['tennis-for-two', '45% 32%'], ['spacewar', '43% 48%'],
  ['colossal-cave-adventure', '46% 40%'], ['galaga', '35% 49%'],
  ['doom-1993', '50% 48%'], ['portal', '49% 50%'],
  ['journey', '50% 61%'], ['balatro', '56% 50%'],
] as const;

export const scenes = representatives.map(([slug, focus], index) => {
  const decade = 1950 + index * 10;
  const game = getGameBySlug(slug);
  if (!game || game.year < decade || game.year >= decade + 10) throw Error(`Invalid era: ${slug}`);
  const count = getGames().filter(g => g.year >= decade && g.year < decade + 10).length;
  return { decade, game, count, focus };
});

export function editorialPicks(lang: Lang) {
  return ['spacewar', 'minesweeper', 'crusader-kings-iii', 'tennis-for-two'].map(slug => {
    const game = getGameBySlug(slug);
    if (!game) throw Error(`Unknown pick: ${slug}`);
    return { game, reason: t(lang, `home.reasons.${slug}`) };
  });
}

interface Story {
  story: string;
  relatedGames: readonly string[];
  status: string;
}

export function sceneLinks(lang: Lang, scene: typeof scenes[number], stories: readonly Story[]) {
  const inEra = (slug: string) => {
    const year = getGameBySlug(slug)?.year;
    return year !== undefined && year >= scene.decade && year < scene.decade + 10;
  };
  const story = stories.find(s => s.relatedGames.includes(scene.game.slug))
    ?? stories.find(s => s.relatedGames.some(inEra));
  const arcade = ['breakout', 'snake'].find(inEra);
  return {
    read: story ? articleHref(lang, story.story) : stories.length ? navHref(lang, 'read') : null,
    readLabel: t(lang, !story ? 'home.bacaLink' : story.status === 'draf' ? 'detail.readDraft' : 'detail.readContext'),
    play: arcade ? `/${lang}/arcade/${arcade}/` : navHref(lang, 'play'),
    playLabel: arcade ? t(lang, 'home.playGame', { game: getGameBySlug(arcade)!.name }) : t(lang, 'home.allGames'),
  };
}
