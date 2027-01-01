import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const baca = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/baca' }),
  schema: z.object({
    title: z.string(),
    story: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string(),
    contentType: z.enum(['review', 'artikel']),
    lang: z.enum(['id', 'en']),
    date: z.coerce.date(),
    status: z.enum(['draf', 'terbit']),
    relatedGames: z.array(z.string()).min(1),
    sources: z
      .array(
        z.object({
          kind: z.string(),
          url: z.url(),
          title: z.string().optional(),
        }),
      )
      .min(1),
  }),
});

export const collections = { baca };
