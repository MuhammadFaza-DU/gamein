import type { Lang } from '../i18n';

export function publicSlug(id: string): string {
  const slug = id.replace(/^(id|en)\//, '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw Error(`Invalid article ID: ${id}`);
  return slug;
}

export function articleHref(lang: Lang, slug: string): string {
  return `/${lang}/baca/${publicSlug(slug)}/`;
}

export function pairedHref(
  entries: readonly { lang: Lang; slug: string }[],
  lang: Lang,
  slug: string,
): string | null {
  const matches = entries.filter(entry => entry.lang === lang && entry.slug === slug);
  if (matches.length > 1) throw Error(`Duplicate article: ${lang}/${slug}`);
  return matches.length ? articleHref(lang, slug) : null;
}

export function readingList<T extends { data: { status: string } }>(posts: readonly T[]) {
  const published = posts.filter(entry => entry.data.status === 'terbit');
  const drafts = posts.filter(entry => entry.data.status === 'draf');
  return { published, drafts, featured: published[0] ?? drafts[0] ?? null };
}
