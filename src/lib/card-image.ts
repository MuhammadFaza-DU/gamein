import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { thumbnailFor } from './thumbnails';
import type { CardImage } from './card-markup';

/** Lebar render kartu (2x dari lebar CSS 232px). */
export const CARD_IMAGE_WIDTH = 460;

/**
 * Satu-satunya tempat URL gambar kartu dihitung, supaya komponen Astro dan
 * endpoint index menghasilkan URL yang sama persis.
 */
export async function cardImage(slug: string): Promise<CardImage | undefined> {
  const thumb: ImageMetadata | undefined = thumbnailFor(slug);
  if (!thumb) return undefined;

  const width = CARD_IMAGE_WIDTH;
  const height = Math.round((thumb.height / thumb.width) * width);
  const optimized = await getImage({ src: thumb, width });
  return { src: optimized.src, width, height };
}
