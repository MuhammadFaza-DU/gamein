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

/** URL halaman katalog. Halaman 1 memakai URL dasar agar tidak ada dua URL untuk konten sama. */
export function catalogPageHref(lang: Lang, page: number): string {
  if (page <= 1) return `/${lang}/katalog/`;
  return `/${lang}/katalog/halaman/${page}/`;
}

/** URL halaman koleksi (indeks dimensi atau satu nilai). */
export function collectionPageHref(
  lang: Lang,
  dimension: string,
  valueId: string | null,
  page: number,
): string {
  const base = valueId
    ? `/${lang}/koleksi/${dimension}/${valueId}/`
    : `/${lang}/koleksi/${dimension}/`;
  if (page <= 1) return base;
  return `${base}halaman/${page}/`;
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
