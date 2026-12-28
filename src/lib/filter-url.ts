import { type Facets, type FilterState } from './filter-types';

export const FILTER_KEYS = {
  q: 'q',
  genres: 'g',
  themes: 't',
  platforms: 'p',
  from: 'dari',
  to: 'sampai',
  sort: 'urut',
  value: 'nilai',
} as const;

function splitValues(raw: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw
    .split(/,(?!\s+Micro Edition(?:,|$))/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    if (!seen.has(part)) {
      seen.add(part);
      out.push(part);
    }
  }
  return out;
}

function intOrUndefined(raw: string | null): number | undefined {
  if (raw === null) return undefined;
  const value = raw.trim();
  if (!/^-?\d+$/.test(value)) return undefined;
  return Number.parseInt(value, 10);
}

function parseSort(raw: string | null): 'baru' | 'lama' | 'judul' {
  return raw === 'lama' || raw === 'judul' ? raw : 'baru';
}

export function parseFilter(search: URLSearchParams): FilterState {
  return {
    q: (search.get(FILTER_KEYS.q) ?? '').trim(),
    g: splitValues(search.get(FILTER_KEYS.genres)),
    t: splitValues(search.getAll(FILTER_KEYS.themes).join(',')),
    p: splitValues(search.getAll(FILTER_KEYS.platforms).join(',')),
    dari: intOrUndefined(search.get(FILTER_KEYS.from)),
    sampai: intOrUndefined(search.get(FILTER_KEYS.to)),
    urut: parseSort(search.get(FILTER_KEYS.sort)),
  };
}

function sorted(values: string[]): string[] {
  return [...values].sort((a, b) => a.localeCompare(b));
}

export function serializeFilter(filter: FilterState): string {
  const params = new URLSearchParams();
  if (filter.q) params.set(FILTER_KEYS.q, filter.q);
  if (filter.g.length > 0) params.set(FILTER_KEYS.genres, sorted(filter.g).join(','));
  for (const value of sorted(filter.t)) params.append(FILTER_KEYS.themes, value);
  for (const value of sorted(filter.p)) params.append(FILTER_KEYS.platforms, value);
  if (filter.dari !== undefined) params.set(FILTER_KEYS.from, String(filter.dari));
  if (filter.sampai !== undefined) params.set(FILTER_KEYS.to, String(filter.sampai));
  if (filter.urut !== 'baru') params.set(FILTER_KEYS.sort, filter.urut);
  return params.toString();
}

export interface RecoverResult {
  state: FilterState;
  /** Token yang dibuang atau dikoreksi, format `dimensi:nilai`, untuk notice pemulihan. */
  invalid: string[];
}

/** Buang nilai filter yang tidak ada di vocabulary dataset dan koreksi rentang tahun (dapat dirender sebagai notice). */
export function recoverFilter(
  filter: FilterState,
  facets: Facets,
  yearRange?: { min: number; max: number },
): RecoverResult {
  const invalid: string[] = [];
  const keepKnown = (dimension: string, values: string[], known: Set<string>): string[] =>
    values.filter((value) => {
      const ok = known.has(value);
      if (!ok) invalid.push(`${dimension}:${value}`);
      return ok;
    });

  const knownGenres = new Set(facets.genres.map((f) => f.value));
  const knownPlatforms = new Set(facets.platforms.map((f) => f.value));

  let dari = filter.dari;
  let sampai = filter.sampai;
  if (dari !== undefined && sampai !== undefined && dari > sampai) {
    invalid.push(`dari:${dari}, sampai:${sampai}`);
    [dari, sampai] = [sampai, dari];
  }
  if (yearRange) {
    if (dari !== undefined && dari > yearRange.max) {
      invalid.push(`dari:${dari}`);
      dari = yearRange.max;
    }
    const exactYear = dari===sampai && filter.q===String(sampai);
    if (!exactYear && sampai !== undefined && sampai < yearRange.min) {
      invalid.push(`sampai:${sampai}`);
      sampai = yearRange.min;
    }
  }

  return {
    state: {
      ...filter,
      dari,
      sampai,
      g: keepKnown('g', filter.g, knownGenres),
      t: keepKnown('t', filter.t, new Set(facets.themes.map(f => f.value))),
      p: keepKnown('p', filter.p, knownPlatforms),
    },
    invalid,
  };
}
