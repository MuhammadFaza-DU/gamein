import { describe, expect, it } from 'vitest';
import { escapeHtml, gameCardMarkup, proceduralCoverMarkup } from '../src/lib/card-markup';

const game = { slug: 'galaga', name: 'Galaga', year: 1981, genres: ['Shooter'] };

describe('escapeHtml', () => {
  it('meng-escape karakter berbahaya', () => {
    expect(escapeHtml('a & b < c > d "e"')).toBe('a &amp; b &lt; c &gt; d &quot;e&quot;');
  });
});

describe('gameCardMarkup', () => {
  it('memuat href, judul, tahun, dan genre', () => {
    const html = gameCardMarkup({ game, lang: 'id' });
    expect(html).toContain('href="/id/katalog/galaga"');
    expect(html).toContain('>Galaga<');
    expect(html).toContain('>1981<');
    expect(html).toContain('>Shooter<');
  });

  it('memakai locale pada href', () => {
    expect(gameCardMarkup({ game, lang: 'en' })).toContain('href="/en/katalog/galaga"');
  });

  it('memakai gambar bila tersedia', () => {
    const html = gameCardMarkup({
      game,
      lang: 'id',
      image: { src: '/_astro/galaga.webp', width: 460, height: 300 },
    });
    expect(html).toContain('<img');
    expect(html).toContain('src="/_astro/galaga.webp"');
    expect(html).toContain('width="460"');
    expect(html).toContain('loading="lazy"');
  });

  it('memakai cover prosedural bila gambar tidak ada', () => {
    const html = gameCardMarkup({ game, lang: 'id' });
    expect(html).not.toContain('<img');
    expect(html).toContain('1981');
  });

  it('tidak menampilkan genre kosong', () => {
    const html = gameCardMarkup({ game: { ...game, genres: [] }, lang: 'id' });
    expect(html).not.toContain('h-0.5 w-0.5');
  });

  it('meng-escape nama game', () => {
    const html = gameCardMarkup({ game: { ...game, name: 'A & B' }, lang: 'id' });
    expect(html).toContain('A &amp; B');
    expect(html).not.toContain('A & B');
  });
});

describe('proceduralCoverMarkup', () => {
  it('deterministik untuk slug yang sama', () => {
    expect(proceduralCoverMarkup('snake', 1976)).toBe(proceduralCoverMarkup('snake', 1976));
  });

  it('memakai token era sesuai tahun', () => {
    expect(proceduralCoverMarkup('snake', 1976)).toContain('--era-1970');
  });

  it('meng-clamp tahun di luar rentang era', () => {
    expect(proceduralCoverMarkup('x', 1900)).toContain('--era-1950');
    expect(proceduralCoverMarkup('x', 2099)).toContain('--era-2020');
  });
});
