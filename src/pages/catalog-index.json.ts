import type { APIRoute } from 'astro';
import { getGames } from '../lib/catalog';
import { cardImage } from '../lib/card-image';

/**
 * Data lengkap untuk filter, sort, dan pagination di halaman katalog.
 *
 * Diambil sekali oleh halaman katalog, bukan ditanam di HTML. Halaman koleksi
 * tidak memakainya karena sudah dipaginasi saat build.
 */
export const GET: APIRoute = async () => {
  const games = await Promise.all(
    getGames().map(async (game) => {
      const image = await cardImage(game.slug);
      return {
        s: game.slug,
        n: game.name,
        y: game.year,
        g: game.genres,
        t: game.themes,
        p: game.platforms,
        ...(image ? { i: image.src, w: image.width, h: image.height } : {}),
      };
    }),
  );

  return new Response(JSON.stringify({ games }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
