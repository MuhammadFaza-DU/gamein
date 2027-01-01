import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { id } from '../src/i18n/id';
import { en } from '../src/i18n/en';
import { gamesLabel } from '../src/lib/labels';
import { t } from '../src/i18n';

it('capitalizes the game count in an era action without changing sentences', () => {
  const label = (lang: 'id' | 'en', count: number) =>
    t(lang, 'home.explore', { games: gamesLabel(lang, count, 'title') });
  expect([label('id', 2), label('en', 1), label('en', 227)])
    .toEqual(['Jelajahi 2 Game', 'Explore 1 Game', 'Explore 227 Games']);
  expect(t('en', 'catalog.result', { games: gamesLabel('en', 1) })).toBe('1 game found');
});

it('capitalizes category and search actions while preserving typed text', () => {
  expect(t('id', 'catalog.activeGenre', { value: 'Puzzle' })).toBe('Genre Puzzle');
  expect(t('en', 'catalog.activePlatform', { value: 'Xbox' })).toBe('Xbox Platform');
  expect(t('id', 'search.searchInCatalog', { query: 'eFootball' })).toBe('Cari eFootball di Katalog');
  expect(t('en', 'search.searchInCatalog', { query: 'eFootball' })).toBe('Search "eFootball" in the Catalog');
});

it('gamesLabel localizes counts without changing year notation',()=>{
  expect([0,1,2,1496].map(n=>gamesLabel('id',n))).toEqual(['0 game','1 game','2 game','1.496 game']);
  expect([0,1,2,1496].map(n=>gamesLabel('en',n))).toEqual(['0 games','1 game','2 games','1,496 games']);
});
it('catalog and article actions use title case',()=>{
  expect([id.catalog.title,id.nav.allGames,id.home.featuredPrimary,id.about.sourcesTitle])
    .toEqual(['Katalog Game','Semua Game','Lihat Detail','Sumber dan Metodologi']);
  expect([en.catalog.title,en.home.featuredPrimary,en.home.bacaTitle]).toEqual(['Game Catalog','View Details','Latest Articles']);
});

const src = fileURLToPath(new URL('../src', import.meta.url));
const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((name) => /\.(astro|ts|css)$/.test(name))
  .map((name) => ({ name, text: readFileSync(join(src, name), 'utf8') }));

function texts(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) => texts(child, path ? `${path}.${key}` : key));
}

/** Seluruhnya huruf besar, misalnya "SOROTAN" atau "01 / JELAJAH". Singkatan dua huruf seperti ID lolos. */
const shouting = (text: string) => {
  const plain = text.replace(/\{\w+\}/g, '');
  return /\p{Lu}{3,}/u.test(plain) && !/\p{Ll}/u.test(plain);
};

describe('label antarmuka', () => {
  it.each([['id', id], ['en', en]])('tidak memakai huruf besar semua di %s', (_, dict) => {
    expect(texts(dict).filter(([, text]) => shouting(text))).toEqual([]);
  });

  it('tidak memaksa huruf besar atau peran eyebrow lewat gaya', () => {
    const found = files.filter(({ text }) => /t-eyebrow|text-transform:\s*uppercase|["'\s]uppercase["'\s]/.test(text));
    expect(found.map(({ name }) => name)).toEqual([]);
  });
});
