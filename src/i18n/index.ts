import { id, type Dict } from './id';
import { en } from './en';

export type Lang = 'id' | 'en';

export const LANGS: Lang[] = ['id', 'en'];

const dicts: Record<Lang, Dict> = { id, en };

export function dict(lang: Lang): Dict {
  return dicts[lang];
}

/** Ambil string UI berdasarkan path bertitik, mis. `t('id', 'nav.allGames')`. */
export function t(lang: Lang, path: string, vars?: Record<string, string | number>): string {
  let node: unknown = dicts[lang];
  for (const segment of path.split('.')) {
    if (node && typeof node === 'object' && segment in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[segment];
    } else {
      node = undefined;
      break;
    }
  }
  let out = typeof node === 'string' ? node : path;
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      out = out.replaceAll(`{${key}}`, String(value));
    }
  }
  return out;
}

export function localeTag(lang: Lang): string {
  return lang === 'id' ? 'id-ID' : 'en-US';
}

export function otherLang(lang: Lang): Lang {
  return lang === 'id' ? 'en' : 'id';
}

/** Bantu pluralisasi ID/EN untuk "game/games". */
export function gamesLabel(lang: Lang, count: number): string {
  if (lang === 'id') return `${count} game`;
  return count === 1 ? `${count} game` : `${count} games`;
}

/** Label dekade per locale: "1990-an" (ID) / "1990s" (EN). */
export function decadeLabel(lang: Lang, decade: number): string {
  return lang === 'id' ? `${decade}-an` : `${decade}s`;
}
