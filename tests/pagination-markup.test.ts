import { describe, expect, it } from 'vitest';
import { paginationMarkup } from '../src/lib/pagination-markup';

const labels = {
  label: 'Navigasi halaman',
  previous: 'Sebelumnya',
  next: 'Berikutnya',
  pageLink: 'Halaman {page}',
};

describe('paginationMarkup', () => {
  it('tidak merender apa pun untuk satu halaman', () => {
    expect(paginationMarkup({ page: 1, pages: 1, hrefFor: String, labels })).toBe('');
    expect(paginationMarkup({ page: 1, pages: 0, hrefFor: String, labels })).toBe('');
  });

  it('menandai halaman aktif dan menyediakan rel prev/next', () => {
    const html = paginationMarkup({ page: 2, pages: 4, hrefFor: (n) => `/katalog/${n}`, labels });
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('rel="prev"');
    expect(html).toContain('rel="next"');
    expect(html).toContain('href="/katalog/1"');
    expect(html).toContain('href="/katalog/3"');
    expect(html).toContain('aria-label="Halaman 2"');
  });

  it('menonaktifkan prev di halaman pertama dan next di halaman terakhir', () => {
    const first = paginationMarkup({ page: 1, pages: 3, hrefFor: String, labels });
    expect(first).not.toContain('rel="prev"');
    expect(first).toContain('rel="next"');

    const last = paginationMarkup({ page: 3, pages: 3, hrefFor: String, labels });
    expect(last).toContain('rel="prev"');
    expect(last).not.toContain('rel="next"');
  });

  it('memakai elipsis untuk daftar panjang', () => {
    const html = paginationMarkup({ page: 38, pages: 75, hrefFor: String, labels });
    expect(html).toContain('…');
    expect(html).toContain('aria-label="Halaman 38"');
  });
});
