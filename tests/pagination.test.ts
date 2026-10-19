import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, clampPage, pageCount, pageLinks, paginate } from '../src/lib/pagination';

describe('pageCount', () => {
  it('membulatkan ke atas', () => {
    expect(pageCount(0)).toBe(0);
    expect(pageCount(1)).toBe(1);
    expect(pageCount(20)).toBe(1);
    expect(pageCount(21)).toBe(2);
    expect(pageCount(1496)).toBe(75);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 45 }, (_, index) => index);

  it('mengambil 20 item per halaman secara default', () => {
    expect(PAGE_SIZE).toBe(20);
    expect(paginate(items, 1).items).toHaveLength(20);
    expect(paginate(items, 1).items[0]).toBe(0);
    expect(paginate(items, 3).items).toHaveLength(5);
    expect(paginate(items, 3).items[0]).toBe(40);
  });

  it('menjepit nomor halaman di luar rentang', () => {
    expect(paginate(items, 0).page).toBe(1);
    expect(paginate(items, 99).page).toBe(3);
    expect(paginate([], 1)).toEqual({ items: [], page: 1, total: 0, pages: 0 });
  });

  it('melaporkan total dan jumlah halaman', () => {
    const result = paginate(items, 2);
    expect(result.total).toBe(45);
    expect(result.pages).toBe(3);
  });
});

describe('clampPage', () => {
  it('menjaga halaman dalam 1..pages', () => {
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(2, 3)).toBe(2);
    expect(clampPage(9, 3)).toBe(3);
    expect(clampPage(1, 0)).toBe(1);
  });
});

describe('pageLinks', () => {
  it('menampilkan semua halaman bila sedikit', () => {
    expect(pageLinks(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageLinks(3, 0)).toEqual([]);
  });

  it('memakai gap untuk daftar panjang', () => {
    const links = pageLinks(38, 75);
    expect(links[0]).toBe(1);
    expect(links[links.length - 1]).toBe(75);
    expect(links).toContain(38);
    expect(links).toContain('gap');
    expect(links.length).toBeLessThanOrEqual(9);
  });

  it('tidak menaruh gap di ujung', () => {
    const links = pageLinks(2, 75);
    expect(links[0]).toBe(1);
    expect(links[1]).not.toBe('gap');
  });
});
