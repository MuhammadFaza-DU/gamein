import { describe, expect, it } from 'vitest';
import { navHref, switchLangPath } from '../src/lib/paths';

describe('navHref', () => {
  it('membangun href per halaman', () => {
    expect(navHref('id', 'home')).toBe('/id/');
    expect(navHref('en', 'home')).toBe('/en/');
    expect(navHref('id', 'allGames')).toBe('/id/katalog');
    expect(navHref('id', 'decades')).toBe('/id/koleksi/dekade');
    expect(navHref('en', 'platforms')).toBe('/en/koleksi/platform');
    expect(navHref('id', 'play')).toBe('/id/arcade');
    expect(navHref('en', 'read')).toBe('/en/baca');
    expect(navHref('id', 'about')).toBe('/id/tentang');
  });
});

describe('switchLangPath', () => {
  it('menukar prefix locale dengan trailing slash', () => {
    expect(switchLangPath('/id/', 'en')).toBe('/en/');
    expect(switchLangPath('/id/katalog/', 'en')).toBe('/en/katalog/');
    expect(switchLangPath('/id/katalog/spacewar', 'en')).toBe('/en/katalog/spacewar');
    expect(switchLangPath('/en/koleksi/dekade/', 'id')).toBe('/id/koleksi/dekade/');
  });

  it('root tanpa prefix menjadi halaman lain', () => {
    expect(switchLangPath('/', 'en')).toBe('/en/');
  });
});
