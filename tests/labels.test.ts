import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { id } from '../src/i18n/id';
import { en } from '../src/i18n/en';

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
