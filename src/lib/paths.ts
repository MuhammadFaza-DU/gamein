import type { Lang } from '../i18n';

export type NavKey =
  | 'home'
  | 'allGames'
  | 'decades'
  | 'genres'
  | 'themes'
  | 'platforms'
  | 'play'
  | 'read'
  | 'about';

const SEGMENTS: Record<Exclude<NavKey, 'home'>, string> = {
  allGames: 'katalog',
  decades: 'koleksi/dekade',
  genres: 'koleksi/genre',
  themes: 'koleksi/tema',
  platforms: 'koleksi/platform',
  play: 'arcade',
  read: 'baca',
  about: 'tentang',
};

export function navHref(lang: Lang, key: NavKey): string {
  if (key === 'home') return `/${lang}/`;
  return `/${lang}/${SEGMENTS[key]}`;
}

/** Ganti prefix locale pada pathname, mempertahankan trailing slash. */
export function switchLangPath(pathname: string, target: Lang): string {
  const match = pathname.match(/^\/(id|en)(\/.*)?$/);
  if (!match) return `/${target}/`;
  const rest = match[2] ?? '';
  const hasTail = rest === '' || rest.endsWith('/');
  const cleaned = rest.replace(/\/+$/, '');
  return `/${target}${cleaned}${hasTail ? '/' : ''}`;
}
