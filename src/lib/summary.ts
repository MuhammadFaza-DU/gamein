import { getGames, type Game, type SummaryBundle, type SummaryLang, type SummaryMap } from './catalog';
import { editionLabel } from './card-markup';

const names = new Map<string, number>();
for (const { name } of getGames()) names.set(name, (names.get(name) ?? 0) + 1);

export function gameTitle(game: Pick<Game, 'name' | 'year' | 'slug'>) {
  const edition = editionLabel(game.slug);
  return (names.get(game.name) ?? 0) > 1
    ? `${game.name} (${game.year}${edition ? `, ${edition}` : ''})`
    : game.name;
}

// Editorial decisions refer to a specific excerpt, not to every mention of the future.
const releasePlans = new Set([
  'battlefield-bad-company',
  'civilization-v', 'crusader-kings-ii', 'call-of-duty-infinite-warfare',
  'crash-bandicoot-4-it-s-about-time', 'watch-dogs-legion', 'fifa-22', 'far-cry-6',
  'gran-turismo-7', 'avatar-frontiers-of-pandora', 'mortal-kombat-1', 'ea-sports-fc-25',
  'tekken-8', 'crisis-core-final-fantasy-vii',
]);
const relatedPlans = new Set([
  'fate-stay-night', 'final-fantasy-xii', 'persona-3', 'the-world-ends-with-you', 'braid',
  'payday-2', 'the-witcher-3-wild-hunt', 'dead-by-daylight', 'hollow-knight', 'cyberpunk-2077',
  'ace-combat-7-skies-unknown', 'arknights',
  'doom-1993', 'air', 'need-for-speed-undercover', 'journey', 'kantai-collection',
  'honor-of-kings', 'hello-neighbor', 'resident-evil-7-biohazard', 'omori',
  'five-nights-at-freddy-s-security-breach', 'life-is-strange-true-colors',
  'poppy-playtime', 'hogwarts-legacy', 'honkai-star-rail', 'pok-mon-legends-z-a',
]);
const otherEnglishPlans = new Set([
  'thief-the-dark-project', 'wii-sports-resort', 'call-of-duty-modern-warfare-iii', 'forza-horizon-6',
  'the-legend-of-zelda-ocarina-of-time', 'persona-4', 'the-witcher-2-assassins-of-kings',
  'euro-truck-simulator-2', 'the-wolf-among-us', 'soma', 'american-truck-simulator',
  'no-man-s-sky', 'kingdom-come-deliverance', 'resident-evil-2-2019', 'final-fantasy-vii-remake',
  'resident-evil-3', 'metroid-dread', 'hollow-knight-silksong', 'kingdom-come-deliverance-ii',
]);
export function releaseContext(slug: string, lang: SummaryLang) {
  if (lang === 'en' && ['project-zomboid', 'friday-night-funkin'].includes(slug)) return 'preview';
  if (lang === 'en') return otherEnglishPlans.has(slug) ? 'related' : undefined;
  if (releasePlans.has(slug)) return 'main';
  return relatedPlans.has(slug) ? 'related' : undefined;
}

// These records have month precision, conflicting dates or a year represented as Jan 1.
// Do not infer precision from the day alone: some games really did launch on the first.
const uncertainDays = new Set([
  'computer-space', 'snake', 'asteroids', 'castle-wolfenstein', 'centipede',
  'e-t-the-extra-terrestrial', '1942', 'tetris', 'marble-madness', 'paperboy', 'bubble-bobble',
  'metroid', 'mega-man', 'super-mario-bros-2', 'the-secret-of-monkey-island', 'battletoads',
  'civilization', 'metroid-ii-return-of-samus', 'the-legend-of-zelda-link-s-awakening', 'simtower',
  'tamagotchi', 'ultimate-mortal-kombat-3', 'crazy-taxi', 'tekken-tag-tournament', 'animal-crossing',
  'chris-sawyer-s-locomotion', 'cabal-online', 'angry-birds-seasons', 'pro-evolution-soccer-2017',
  'gran-turismo-sport', 'wordle', 'friday-night-funkin', 'project-zomboid',
]);
export function recordedDay({slug, firstRelease}: Pick<Game, 'slug' | 'firstRelease'>) {
  if (!firstRelease || firstRelease.endsWith('-01-01') || uncertainDays.has(slug)) return null;
  return firstRelease;
}

export interface ResolvedSummary {
  bundle: SummaryBundle;
  /** Language actually shown, which may differ from the page language. */
  lang: SummaryLang;
  /** True when the page language had no article and another language is shown. */
  fallback: boolean;
}

/**
 * Pick the summary to render for a page language.
 *
 * The site never machine-translates quoted text, so an Indonesian page falls
 * back to the English article rather than to a fabricated translation.  The
 * caller is expected to disclose that fallback instead of presenting English
 * prose as Indonesian.
 */
export function resolveSummary(
  summaries: SummaryMap | undefined,
  lang: SummaryLang,
): ResolvedSummary | null {
  if (!summaries) return null;

  const own = summaries[lang];
  if (own && own.text.trim()) return { bundle: own, lang, fallback: false };

  const other: SummaryLang = lang === 'id' ? 'en' : 'id';
  const alternative = summaries[other];
  if (alternative && alternative.text.trim()) {
    return { bundle: alternative, lang: other, fallback: true };
  }

  return null;
}
