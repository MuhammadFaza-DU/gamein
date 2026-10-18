import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { getGames } from '../src/lib/catalog';

const dir = new URL('../src/content/baca/', import.meta.url);
const files = readdirSync(dir).filter((file) => file.endsWith('.md'));
const fixtureSlugs = new Set(getGames().map((game) => game.slug));

interface BacaFrontmatter {
  title: string;
  description: string;
  contentType: 'review' | 'artikel';
  lang: 'id' | 'en';
  status: 'draf' | 'terbit';
  relatedGames: string[];
  sources: Array<{ kind: string; url: string; title?: string }>;
}

describe('konten Baca (draf) vs fixture', () => {
  it('berisi 6 artikel', () => {
    expect(files.length).toBe(6);
  });

  for (const file of files) {
    it(`${file}: frontmatter valid dan tertaut ke fixture`, () => {
      const raw = readFileSync(new URL(file, dir), 'utf8');
      const fm = parseYaml(raw.split('---')[1] ?? '') as BacaFrontmatter;

      expect(fm.title.trim().length).toBeGreaterThan(0);
      expect(fm.description.trim().length).toBeGreaterThan(0);
      expect(['review', 'artikel']).toContain(fm.contentType);
      expect(fm.lang).toBe('id');
      expect(fm.status).toBe('draf');

      expect(fm.relatedGames.length).toBeGreaterThanOrEqual(1);
      for (const slug of fm.relatedGames) {
        expect(fixtureSlugs.has(slug), `${file}: ${slug} ada di fixture`).toBe(true);
      }

      expect(fm.sources.length).toBeGreaterThanOrEqual(1);
      for (const source of fm.sources) {
        expect(source.url).toMatch(/^https?:\/\//);
      }

      // Aturan R-02: tanpa em dash atau en dash di konten.
      expect(raw.includes('\u2014')).toBe(false);
      expect(raw.includes('\u2013')).toBe(false);
    });
  }
});
