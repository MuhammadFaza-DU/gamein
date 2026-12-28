import { localeTag, t, type Lang } from '../i18n';

export function formatDate(lang: Lang, value: string | Date): string {
  const date = typeof value === 'string' ? new Date(`${value}T00:00:00Z`) : value;
  return new Intl.DateTimeFormat(localeTag(lang), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Jenis tulisan untuk baris keterangan, misalnya "Draf artikel" atau "Review". */
export function postKind(lang: Lang, post: { contentType: string; status: string }): string {
  const kind = post.contentType === 'artikel' ? 'Artikel' : 'Review';
  return t(lang, `baca.${post.status === 'draf' ? 'draft' : 'type'}${kind}`);
}

export function formatNumber(lang: Lang, value: number): string {
  return new Intl.NumberFormat(localeTag(lang)).format(value);
}
