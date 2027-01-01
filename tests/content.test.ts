import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { getGames } from '../src/lib/catalog';
import {articleHref,pairedHref,publicSlug,readingList} from '../src/lib/articles';

const dir = new URL('../src/content/baca/', import.meta.url);
const files = readdirSync(dir,{recursive:true,encoding:'utf8'}).filter(file=>file.endsWith('.md')).map(file=>file.replaceAll('\\','/'));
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
  it('articleHref keeps six unique pairs on the same public path', () => {
    expect(articleHref('en','galaga')).toBe('/en/baca/galaga/');
    expect(files).toHaveLength(12);
    for(const file of files.filter(f=>!f.includes('/'))){
      const pair = [file,'en/'+file].map(f=>parseYaml(readFileSync(new URL(f,dir),'utf8').split('---')[1]));
      expect(pair[0].relatedGames).toEqual(pair[1].relatedGames);
      expect(pair.map(item => item.story)).toEqual([file.slice(0,-3),file.slice(0,-3)]);
      expect(pair[0].sources).toEqual(pair[1].sources);
      expect(pair[0].title).not.toBe(pair[1].title);
      expect(publicSlug('en/'+file.slice(0,-3))).toBe(file.slice(0,-3));
    }
  });
  it('pairedHref never silently chooses another story',()=>{
    const item = {lang:'en',slug:'galaga'} as const;
    expect(pairedHref([], 'en','galaga')).toBeNull();
    expect(pairedHref([item],'en','galaga')).toBe('/en/baca/galaga/');
    expect(()=>pairedHref([item,item],'en','galaga')).toThrow();
    expect(()=>articleHref('id','../galaga')).toThrow();
  });
  it('readingList distinguishes empty, draft, public and mixed lists',()=>{
    const draft={data:{status:'draf'}}, post={data:{status:'terbit'}};
    for(const list of [[],[draft],[post],[draft,post]]){
      const {featured, drafts,published} = readingList(list);
      expect(featured).toBe(list.includes(post)?post:list.includes(draft)?draft:null);
      expect(drafts.length).toEqual(Number(list.includes(draft)));
      expect(published.length).toEqual(Number(list.includes(post)));
    }
  });

  for (const file of files) {
    it(`${file}: frontmatter valid dan tertaut ke fixture`, () => {
      const raw = readFileSync(new URL(file, dir), 'utf8');
      const fm = parseYaml(raw.split('---')[1] ?? '') as BacaFrontmatter;

      expect(fm.title.trim().length).toBeGreaterThan(0);
      expect(fm.description.trim().length).toBeGreaterThan(0);
      expect(['review', 'artikel']).toContain(fm.contentType);
      expect(fm.lang).toBe(file.startsWith('en/')?'en':'id');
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
