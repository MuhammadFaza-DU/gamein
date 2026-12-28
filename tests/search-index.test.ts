import { GET } from '../src/pages/search-index.json';
import { getGames } from '../src/lib/catalog';
import { describe, expect, it } from 'vitest';

describe('search index payload', () => {
  it('menerbitkan semua atribut pencarian sesuai katalog', async () => {
    const response = await GET({} as Parameters<typeof GET>[0]);
    expect((await response.json()).games).toEqual(getGames().map(game=>({
      s:game.slug, n:game.name, y:game.year, g:game.genres, t:game.themes, p:game.platforms
    })));
  });
});
