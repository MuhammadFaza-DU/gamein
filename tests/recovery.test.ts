import { expect, it } from 'vitest';
import { computeFacets, getGames } from '../src/lib/catalog';
import { parseFilter, recoverFilter } from '../src/lib/filter-url';
import { catalogReturn } from '../src/lib/paths';
import { validEntries } from '../src/lib/filter-core';
import { pageRange, paginate } from '../src/lib/pagination';

it('catalogReturn accepts catalog routes and rejects untrusted destinations', () => {
  expect(catalogReturn('/id/katalog/?g=Puzzle&page=2','en')).toBe('/en/katalog/?g=Puzzle&page=2');
  expect(catalogReturn('/en/katalog/halaman/3/','id')).toBe('/id/katalog/halaman/3/');
  for (const value of [null, '//example.com/id/katalog/', '/id/katalog/../', '/id/katalog/?next=foo',
    '/id/katalog/?page=0', '/id/katalog/galaga/', '/id/katalog/?q=%zz']) {
    expect(catalogReturn(value, 'id')).toBeNull();
  }
});
it('does not send a reader to a missing or ambiguous catalog page', () => {
  expect(catalogReturn('/en/katalog/halaman/75/', 'id', 75)).toBe('/id/katalog/halaman/75/');
  for (const path of ['/id/katalog/halaman/76/', '/id/katalog/?page=9999', '/en/katalog/?page=3&page=4',
    '/id/katalog/halaman/2/?page=4', '/id/katalog/?q=galaga&q=oxo']) {
    expect(catalogReturn(path, 'en', 75)).toBeNull();
  }
});
it('parseFilter preserves repeated selections and commas inside platform names', () => {
  const state = parseFilter(new URLSearchParams('g=Puzzle&g=Shooter&p=Java+Platform%2C+Micro+Edition'));
  expect(state.g).toEqual(['Puzzle','Shooter']);
  expect(state.p).toEqual(['Java Platform, Micro Edition']);
});
it('recoverFilter distinguishes discarded categories and corrected dates', () => {
  const state = parseFilter(new URLSearchParams('g=SALAH&dari=1995&sampai=1990'));
  const result = recoverFilter(state,computeFacets(getGames()));
  expect(result.invalid).toEqual(['g:SALAH']);
  expect(result.swapped).toBe(true);
  expect(result.state).toMatchObject({dari:1990,sampai:1995});
});
it('validEntries rejects broken rows even after a valid row', () => {
  const row = {s:'example-1990',n:'Example',y:1990,g:[],p:['Windows'],t:[]};
  expect(validEntries([row])).toBe(true);
  for (const bad of [null, {...row,g:[null]}, {...row,s:'../'}, {...row,p:null}, {...row,y:'1990'}])
    expect(validEntries([row,bad])).toBe(false);
  expect(validEntries([])).toBe(false);
});
it('rejects incomplete and duplicate index records instead of reporting fewer results', () => {
  const row = {s:'oxo',n:'OXO',y:1952,g:['Puzzle'],t:[],p:['EDSAC']};
  expect(validEntries([row], 2)).toBe(false);
  expect(validEntries([row, row], 2)).toBe(false);
  expect(validEntries([row, {...row,s:'galaga',n:'Galaga',y:1981}], 2)).toBe(true);
});
it('pageRange ends only on the final nonempty page', () => {
  expect(pageRange(paginate(Array(227),2))).toEqual({first:21,last:40,final:false});
  expect(pageRange(paginate(Array(227),12))).toEqual({first:221,last:227,final:true});
  expect(pageRange(paginate([1],1))).toEqual({first:1,last:1,final:true});
  expect(pageRange(paginate([],1))).toEqual({first:0,last:0,final:false});
});
