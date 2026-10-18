import { describe, expect, it } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { variantFor } from '../src/lib/covers';

describe('variantFor', () => {
  it('deterministik untuk slug yang sama', () => {
    for (const game of getGames()) {
      expect(variantFor(game.slug)).toBe(variantFor(game.slug));
    }
  });

  it('ketiga varian terpakai pada 21 slug fixture', () => {
    const variants = new Set(getGames().map((game) => variantFor(game.slug)));
    expect(variants.size).toBe(3);
  });
});
