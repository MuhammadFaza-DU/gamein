/**
 * Markup navigasi pagination, dipakai server (Astro) dan browser (filter
 * klien). Satu sumber supaya dua jalur render tidak pernah berbeda.
 */

import { pageLinks } from './pagination';

export interface PaginationLabels {
  label: string;
  previous: string;
  next: string;
  pageLink: string;
}

export interface PaginationInput {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
  labels: PaginationLabels;
}

const ITEM = 'flex h-11 min-w-11 items-center justify-center rounded-s px-3 t-label';
const ACTIVE = `${ITEM} bg-accent font-semibold text-accent-ink`;
const IDLE = `${ITEM} border border-border bg-raised text-text-secondary transition-colors duration-[120ms] hover:text-text`;
const DISABLED = `${ITEM} cursor-not-allowed border border-border text-muted opacity-50`;
const GAP = 'flex h-11 min-w-8 items-center justify-center t-label text-muted';

function fill(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function paginationMarkup({ page, pages, hrefFor, labels }: PaginationInput): string {
  if (pages <= 1) return '';

  const parts: string[] = [];
  parts.push(
    `<nav class="flex flex-wrap items-center justify-center gap-1.5" aria-label="${escapeHtml(labels.label)}">`,
  );

  parts.push(
    page > 1
      ? `<a href="${escapeHtml(hrefFor(page - 1))}" rel="prev" class="${IDLE}" aria-label="${escapeHtml(labels.previous)}"><span aria-hidden="true">‹</span></a>`
      : `<span class="${DISABLED}" aria-hidden="true">‹</span>`,
  );

  for (const item of pageLinks(page, pages)) {
    if (item === 'gap') {
      parts.push(`<span class="${GAP}" aria-hidden="true">…</span>`);
    } else if (item === page) {
      parts.push(
        `<span class="${ACTIVE}" aria-current="page" tabindex="-1" aria-label="${escapeHtml(fill(labels.pageLink, { page: item }))}">${item}</span>`,
      );
    } else {
      parts.push(
        `<a href="${escapeHtml(hrefFor(item))}" class="${IDLE}" aria-label="${escapeHtml(fill(labels.pageLink, { page: item }))}">${item}</a>`,
      );
    }
  }

  parts.push(
    page < pages
      ? `<a href="${escapeHtml(hrefFor(page + 1))}" rel="next" class="${IDLE}" aria-label="${escapeHtml(labels.next)}"><span aria-hidden="true">›</span></a>`
      : `<span class="${DISABLED}" aria-hidden="true">›</span>`,
  );

  parts.push(`</nav>`);
  return parts.join('');
}
