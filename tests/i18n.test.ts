import { describe, expect, it } from 'vitest';
import { LANGS, dict, t } from '../src/i18n';
import { id } from '../src/i18n/id';
import { en } from '../src/i18n/en';

type AnyRecord = Record<string, unknown>;

function walk(node: unknown, path: string, out: string[]): void {
  if (typeof node === 'string') {
    out.push(path);
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as AnyRecord)) {
      walk(value, path ? `${path}.${key}` : key, out);
    }
  }
}

function collect(node: unknown): Map<string, string> {
  const paths: string[] = [];
  walk(node, '', paths);
  const map = new Map<string, string>();
  for (const path of paths) map.set(path, t2(node, path));
  return map;
}

function t2(node: unknown, path: string): string {
  let current: unknown = node;
  for (const segment of path.split('.')) {
    current = (current as AnyRecord)[segment];
  }
  return current as string;
}

describe('i18n dictionaries', () => {
  it('id dan en memiliki kunci identik', () => {
    const idKeys = collect(id);
    const enKeys = collect(en);
    expect([...enKeys.keys()].sort()).toEqual([...idKeys.keys()].sort());
  });

  it('tidak ada string kosong', () => {
    for (const lang of LANGS) {
      const strings = collect(dict(lang));
      for (const [path, value] of strings) {
        expect(value.trim().length, `${lang}:${path}`).toBeGreaterThan(0);
      }
    }
  });

  it('tidak memakai em dash atau en dash', () => {
    for (const lang of LANGS) {
      const strings = collect(dict(lang));
      for (const [path, value] of strings) {
        expect(value.includes('—'), `${lang}:${path} em dash`).toBe(false);
        expect(value.includes('–'), `${lang}:${path} en dash`).toBe(false);
      }
    }
  });

  it('t() mengambil string dan mengisi variabel', () => {
    expect(t('id', 'nav.allGames')).toBe('Semua game');
    expect(t('en', 'nav.allGames')).toBe('All games');
    expect(t('id', 'search.searchInCatalog', { query: 'space' })).toBe('Cari space di katalog');
    expect(t('en', 'search.resultCount', { shown: 8, count: 67 })).toBe('8 of 67 results');
  });
});
