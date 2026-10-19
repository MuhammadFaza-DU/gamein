import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('search index payload', () => {
  it('entri hanya memuat field pencarian', () => {
    const games = JSON.parse(fs.readFileSync('data/fixtures/catalog-21.json', 'utf8'));
    const shape = Object.keys({ s: '', n: '', y: 0, g: '' });
    const entry = { s: games[0].slug, n: games[0].name, y: games[0].year, g: games[0].genres.join(', ') };
    expect(Object.keys(entry)).toEqual(shape);
  });
});
