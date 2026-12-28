import type { APIRoute } from 'astro';
import { getGames } from '../lib/catalog';

/**
 * Indeks pencarian untuk overlay Ctrl+K.
 *
 * Diambil saat pencarian dibuka, terpisah dari gambar katalog.
 */
export const GET: APIRoute = () => {
  const games = getGames().map((game) => ({
    s: game.slug,
    n: game.name,
    y: game.year,
    g: game.genres,
    t: game.themes,
    p: game.platforms,
  }));

  return new Response(JSON.stringify({ games }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
