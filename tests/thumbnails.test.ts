import { expect, it } from 'vitest';
import { getGames } from '../src/lib/catalog';
import { thumbnailFor, thumbSourceFor } from '../src/lib/thumbnails';

it('does not transfer attribution from samples to the collected WebP or to generated art', () => {
  const generated: string[] = [];
  for (const {slug} of getGames()) {
    const image = thumbnailFor(slug);
    if (!image) generated.push(slug);
    else expect(String(image)).toContain(`/thumbs/${slug}.webp`);
    expect(thumbSourceFor(slug), slug).toBeUndefined();
  }
  expect(generated.sort()).toEqual([
    'angry-birds-star-wars', 'fortnite-battle-royale', 'freecol', 'grand-theft-auto-online', 'm-u-g-e-n',
  ]);
});
