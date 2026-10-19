import { describe, expect, it } from 'vitest';
import { catalogPageHref, collectionPageHref } from '../src/lib/paths';

describe('catalogPageHref', () => {
  it('halaman 1 memakai URL dasar', () => {
    expect(catalogPageHref('id', 1)).toBe('/id/katalog/');
    expect(catalogPageHref('en', 0)).toBe('/en/katalog/');
  });

  it('halaman lain memakai segmen halaman', () => {
    expect(catalogPageHref('en', 3)).toBe('/en/katalog/halaman/3/');
  });
});

describe('collectionPageHref', () => {
  it('indeks dimensi', () => {
    expect(collectionPageHref('id', 'platform', null, 1)).toBe('/id/koleksi/platform/');
    expect(collectionPageHref('id', 'platform', null, 3)).toBe('/id/koleksi/platform/halaman/3/');
  });

  it('satu nilai koleksi', () => {
    expect(collectionPageHref('en', 'genre', 'shooter', 1)).toBe('/en/koleksi/genre/shooter/');
    expect(collectionPageHref('en', 'genre', 'shooter', 2)).toBe('/en/koleksi/genre/shooter/halaman/2/');
  });
});
