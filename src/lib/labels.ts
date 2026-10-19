/**
 * Label kecil yang dipakai juga oleh skrip browser. Dipisah dari `i18n/index.ts`
 * supaya bundle klien tidak ikut membawa seluruh kamus ID dan EN.
 */

export type LabelLang = 'id' | 'en';

/** "3 game" (ID) / "1 game" + "3 games" (EN). */
export function gamesLabel(lang: LabelLang, count: number): string {
  if (lang === 'id') return `${count} game`;
  return count === 1 ? `${count} game` : `${count} games`;
}

/** Label dekade per locale: "1990-an" (ID) / "1990s" (EN). */
export function decadeLabel(lang: LabelLang, decade: number): string {
  return lang === 'id' ? `${decade}-an` : `${decade}s`;
}
