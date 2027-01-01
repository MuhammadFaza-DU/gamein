/**
 * Satu sumber markup kartu game dan cover prosedural.
 *
 * Modul ini murni (tanpa API Astro) supaya markup yang dirender server saat
 * build identik dengan markup yang dirender browser saat filter/pagination
 * berjalan di klien. Jangan menambahkan impor yang menarik dataset ke sini.
 */

import { eraTokenOf } from './era';
import { variantFor } from './covers';

export interface CardGame {
  slug: string;
  name: string;
  year: number;
  genres: string[];
}

export interface CardImage {
  src: string;
  width: number;
  height: number;
}

const BAR_HEIGHTS = [16, 30, 22, 44, 26, 34];
const SIGNAL_HEIGHTS = [12, 26, 40, 26, 12];

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Cover prosedural deterministik: bars, orbit, atau signal per slug. */
export function proceduralCoverMarkup(slug: string, year: number, className = ''): string {
  const variant = variantFor(slug);
  const era = eraTokenOf(year);
  const wrapper = ['relative overflow-hidden rounded-chip bg-raised', className].filter(Boolean).join(' ');

  const parts = [
    `<div class="${wrapper}" aria-hidden="true">`,
    `<span class="absolute inset-0 opacity-[0.08]" style="background: var(--${era})"></span>`,
    `<span class="relative z-10 block pl-3.5 pt-3">`,
    `<span class="t-display-l block text-text">${escapeHtml(String(year))}</span>`,
    `</span>`,
  ];

  if (variant === 'bars') {
    parts.push(`<div class="absolute inset-x-3.5 bottom-3.5 flex h-[44px] items-end gap-1">`);
    for (const height of BAR_HEIGHTS) {
      parts.push(`<span class="flex-1 rounded-xs" style="height:${height}px;background:var(--${era})"></span>`);
    }
    parts.push(`</div>`);
  } else if (variant === 'orbit') {
    parts.push(`<div class="absolute inset-x-0 bottom-0 h-[70px]">`);
    parts.push(
      `<span class="absolute bottom-[-30px] left-[58%] h-[110px] w-[110px] rounded-pill border" style="border-color: var(--${era})"></span>`,
    );
    parts.push(
      `<span class="absolute bottom-[-6px] left-[70%] h-[50px] w-[50px] rounded-pill border" style="border-color: var(--${era})"></span>`,
    );
    parts.push(
      `<span class="absolute bottom-[18px] left-[79%] h-3 w-3 rounded-pill" style="background: var(--${era})"></span>`,
    );
    parts.push(`</div>`);
  } else {
    parts.push(`<div class="absolute inset-x-3.5 bottom-3.5 flex h-[40px] items-end justify-center gap-1.5">`);
    for (const height of SIGNAL_HEIGHTS) {
      parts.push(`<span class="w-[10%] rounded-xs" style="height:${height}px;background:var(--${era})"></span>`);
    }
    parts.push(`</div>`);
  }

  parts.push(`</div>`);
  return parts.join('');
}

export interface GameCardInput {
  game: CardGame;
  lang: 'id' | 'en';
  image?: CardImage;
  className?: string;
}

export function editionLabel(slug: string): string {
  return /-q(37115|35407)$/.test(slug) ? 'Game Gear / Master System'
    : /-q(37123|35627)$/.test(slug) ? 'Sega Genesis' : '';
}

/** Kartu game: art (gambar resmi atau cover prosedural) + judul + tahun/genre. */
export function gameCardMarkup({ game, lang, image, className }: GameCardInput): string {
  const href = `/${lang}/katalog/${game.slug}`;
  const linkClass = ['group flex flex-col gap-2.5', className].filter(Boolean).join(' ');
  const genre = game.genres[0];
  const edition = editionLabel(game.slug);

  const art = image
    ? `<img data-cover="${escapeHtml(game.slug)}" data-year="${game.year}" src="${escapeHtml(image.src)}" width="${image.width}" height="${image.height}" alt="" loading="lazy" decoding="async" class="game-card-art h-full w-full object-cover">`
    : proceduralCoverMarkup(game.slug, game.year, 'h-full w-full');

  const meta = `<span class="card-year" style="border-color:var(--${eraTokenOf(game.year)})">${game.year}</span>` +
    (genre ? `<span>${escapeHtml(genre)}</span>` : '');

  return (
    `<a href="${escapeHtml(href)}" class="${linkClass}">` +
    `<span class="relative block aspect-[232/150] overflow-hidden rounded-chip bg-raised">${art}</span>` +
    `<span class="flex flex-col gap-[3px]">` +
    `<span class="t-body font-semibold text-text">${escapeHtml(game.name)}</span>` +
    (edition ? `<span class="t-caption text-text-secondary">${edition}</span>` : '') +
    `<span class="flex flex-wrap items-center gap-1.5 t-caption text-muted">${meta}</span>` +
    `</span>` +
    `</a>`
  );
}
