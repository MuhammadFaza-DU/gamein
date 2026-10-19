import { describe, expect, it } from 'vitest';
import { DIMENSIONS, collectionValues, nextSuggestion } from '../src/lib/collections';
import { getGames } from '../src/lib/catalog';

describe('dimensi koleksi', () => {
  it('tidak memuat tema sebagai dimensi', () => {
    expect(DIMENSIONS).toEqual(['dekade', 'genre', 'platform']);
    expect(DIMENSIONS).not.toContain('tema');
  });

  it('setiap dimensi menghasilkan nilai yang bisa dibuka', () => {
    for (const dimension of DIMENSIONS) {
      const values = collectionValues('id', dimension);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value.id).toMatch(/^[a-z0-9-]+$/);
        expect(value.count).toBeGreaterThan(0);
      }
    }
  });

  it('saran lanjutan tidak pernah menunjuk dimensi tema', () => {
    const games = getGames();
    for (const dimension of DIMENSIONS) {
      const [first] = collectionValues('id', dimension);
      const suggestion = nextSuggestion(dimension, first.value, games);
      if (suggestion.kind === 'collection') {
        expect(DIMENSIONS).toContain(suggestion.dimension);
        expect(suggestion.dimension).not.toBe('tema');
      }
    }
  });

  it('dekade tetap melingkar ke dekade berikutnya', () => {
    const suggestion = nextSuggestion('dekade', '1950', getGames());
    expect(suggestion).toEqual({ kind: 'collection', dimension: 'dekade', value: '1960' });
  });
});
