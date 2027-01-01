import type { Lang } from '../i18n';
import { parseFilter, serializeFilter } from './filter-url';

export type NavKey =
  | 'home'
  | 'allGames'
  | 'decades'
  | 'genres'
  | 'platforms'
  | 'play'
  | 'read'
  | 'about';

const SEGMENTS: Record<Exclude<NavKey, 'home'>, string> = {
  allGames: 'katalog',
  decades: 'koleksi/dekade',
  genres: 'koleksi/genre',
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

export function catalogReturn(raw: string | null, lang: Lang, pages = Infinity): string | null {
  if (!raw || raw.length > 4096 || /%(?![\da-f]{2})/i.test(raw)) return null;
  const match = /^\/(?:id|en)\/katalog(?:\/halaman\/([1-9]\d{0,3}))?\/?(?:\?([^#]*))?$/.exec(raw);
  if (!match) return null;
  const params = new URLSearchParams(match[2] ?? '');
  const allowed = new Set(['q','g','p','t','dari','sampai','urut','page']);
  if ([...params.keys()].some(k => !allowed.has(k))) return null;
  if (match[1] && params.has('page')) return null;
  if (['page', 'q', 'urut', 'dari', 'sampai'].some(key => params.getAll(key).length > 1)) return null;
  const page = params.get('page') ?? match[1] ?? '1';
  if (!/^[1-9]\d{0,3}$/.test(page) || Number(page) > pages) return null;
  const query = new URLSearchParams(serializeFilter(parseFilter(params)));
  if (!query.size) return catalogPageHref(lang,Number(page));
  if (page !== '1') query.set('page',page);
  return `${catalogPageHref(lang,1)}?${query}`;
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
