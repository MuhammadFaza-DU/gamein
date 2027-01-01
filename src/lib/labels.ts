/**
 * Label kecil yang dipakai juga oleh skrip browser. Dipisah dari `i18n/index.ts`
 * supaya bundle klien tidak ikut membawa seluruh kamus ID dan EN.
 */

export type LabelLang = 'id' | 'en';

const numbers = {id:new Intl.NumberFormat('id-ID'),en:new Intl.NumberFormat('en-US')};
export function formatNumber(lang: LabelLang, value:number) {
  return numbers[lang].format(value);
}

/** "3 game" (ID) / "1 game" + "3 games" (EN). */
export function gamesLabel(lang: LabelLang, count: number, style: 'sentence' | 'title' = 'sentence'): string {
  const noun = style === 'title' ? 'Game' : 'game';
  const plural = lang === 'en' && count !== 1 ? 's' : '';
  return `${formatNumber(lang, count)} ${noun}${plural}`;
}

/** Label dekade per locale: "1990-an" (ID) / "1990s" (EN). */
export function decadeLabel(lang: LabelLang, decade: number): string {
  return lang === 'id' ? `${decade}-an` : `${decade}s`;
}
