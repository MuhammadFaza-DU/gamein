import { describe, expect, it } from 'vitest';
import { EMPTY_FILTER, computeFacets, getGames, type FilterState } from '../src/lib/catalog';
import { parseFilter, recoverFilter, serializeFilter } from '../src/lib/filter-url';

const cases: FilterState[] = [
  { ...EMPTY_FILTER },
  { ...EMPTY_FILTER, q: 'space' },
  { ...EMPTY_FILTER, t: ['Sci-Fi'], p: ['Java Platform, Micro Edition', 'Windows'] },
  { ...EMPTY_FILTER, q: 'tennis for two', g: ['Sports'] },
  { ...EMPTY_FILTER, g: ['Shooter', 'Puzzle'] },
  { ...EMPTY_FILTER, p: ['Xbox Series X and Series S', 'Microsoft Windows'] },
  { ...EMPTY_FILTER, dari: 1980, sampai: 1999 },
  { ...EMPTY_FILTER, q: 'a,b', dari: 1952 },
  { ...EMPTY_FILTER, urut: 'judul' },
  { ...EMPTY_FILTER, urut: 'lama', g: ['RPG'] },
];

const sorted = (values: string[]) => [...values].sort();

describe('parse/serialize round-trip', () => {
  for (const [index, state] of cases.entries()) {
    it(`kasus ${index}`, () => {
      const round = parseFilter(new URLSearchParams(serializeFilter(state)));
      const normalized: FilterState = {
        ...state,
        g: sorted(state.g),
        t: sorted(state.t),
        p: sorted(state.p),
      };
      expect(round).toEqual(normalized);
    });
  }
});

describe('parse toleran', () => {
  it('nilai tahun non-angka diabaikan', () => {
    const filter = parseFilter(new URLSearchParams('dari=abc&sampai=199x'));
    expect(filter.dari).toBeUndefined();
    expect(filter.sampai).toBeUndefined();
  });

  it('duplikat, spasi, dan bagian kosong dibersihkan', () => {
    const filter = parseFilter(new URLSearchParams('g=Shooter,%20Shooter,,Puzzle'));
    expect(filter.g).toEqual(['Shooter', 'Puzzle']);
  });

  it('urut tidak dikenal jatuh ke default baru', () => {
    expect(parseFilter(new URLSearchParams('urut=xx')).urut).toBe('baru');
    expect(parseFilter(new URLSearchParams('urut=judul')).urut).toBe('judul');
  });
});

describe('recoverFilter', () => {
  const facets = computeFacets(getGames());

  it('membuang nilai tak dikenal dan melaporkannya', () => {
    const result = recoverFilter({ ...EMPTY_FILTER, g: ['nonexist', 'Puzzle'] }, facets);
    expect(result.state.g).toEqual(['Puzzle']);
    expect(result.invalid).toContain('g:nonexist');
  });

  it('memulihkan pintasan tema dan rentang terbalik', () => {
    const parsed = parseFilter(new URLSearchParams('t=Sci-Fi&g=Puzzle'));
    expect(recoverFilter(parsed, facets).state.t).toEqual(['Sci-Fi']);
    expect(parsed.g).toEqual(['Puzzle']);
    expect(serializeFilter(parsed)).toBe('g=Puzzle&t=Sci-Fi');
    expect(recoverFilter({...parsed, dari: 2000, sampai: 1990},facets).state).toMatchObject({dari:1990,sampai:2000});
  });

  it('mengoreksi rentang tahun di luar dataset dan melaporkannya', () => {
    const high = recoverFilter({ ...EMPTY_FILTER, dari: 9999 }, facets, { min: 1952, max: 2021 });
    expect(high.state.dari).toBe(2021);
    expect(high.invalid).toContain('dari:9999');

    const low = recoverFilter({ ...EMPTY_FILTER, sampai: 1000 }, facets, { min: 1952, max: 2021 });
    expect(low.state.sampai).toBe(1952);
    expect(low.invalid).toContain('sampai:1000');

    const clean = recoverFilter({ ...EMPTY_FILTER, dari: 1980, sampai: 1999 }, facets, {
      min: 1952,
      max: 2021,
    });
    expect(clean.state.dari).toBe(1980);
    expect(clean.state.sampai).toBe(1999);
    expect(clean.invalid).toEqual([]);
  });
});
it('keeps an exact empty year distinct from the opening decade',()=>{
  const input=parseFilter(new URLSearchParams('q=1950&dari=1950&sampai=1950'));
  expect(recoverFilter(input,computeFacets(getGames()),{min:1952,max:2026}).state).toEqual(input);
});

it('corrects both ends of an excessive range but preserves links to boundary decades', () => {
  const range = { min: 1952, max: 2026 };
  const recover = (dari: number, sampai: number) =>
    recoverFilter({ ...EMPTY_FILTER, dari, sampai }, computeFacets(getGames()), range);
  const result = recover(9999, 1000);
  expect(result.state).toMatchObject({ dari: 1952, sampai: 2026 });
  expect(result.swapped).toBe(true);
  expect(result.invalid).toEqual(['dari:1000', 'sampai:9999']);
  for (const year of [1950, 2020]) {
    expect(recover(year, year + 9).state).toMatchObject({ dari: year, sampai: year + 9 });
  }
});
