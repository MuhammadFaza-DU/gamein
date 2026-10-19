import type { APIRoute } from 'astro';
import { getGames } from '../lib/catalog';

/**
 * Indeks pencarian untuk overlay Ctrl+K.
 *
 * Diambil sekali per sesi dari browser, bukan ditanam di setiap halaman:
 * pada 1.496 record isinya ±117 KB, dan sebelumnya blok yang sama disalin
 * ke semua halaman hasil build.
 */
export const GET: APIRoute = () => {
  const games = getGames().map((game) => ({
    s: game.slug,
    n: game.name,
    y: game.year,
    g: game.genres.join(', '),
  }));

  return new Response(JSON.stringify({ games }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
