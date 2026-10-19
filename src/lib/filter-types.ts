/**
 * Tipe dan konstanta filter yang murni (tanpa dataset), supaya skrip browser
 * tidak pernah menarik fixture JSON ke dalam bundle.
 */

/** Nilai khusus filter tema: record yang tidak punya tema tercatat. */
export const THEME_UNRECORDED = 'tidak-tercatat';

export interface FilterState {
  q: string;
  /** Genre terpilih (OR di dalam dimensi). */
  g: string[];
  /** Tema terpilih; `THEME_UNRECORDED` berarti record tanpa tema. */
  t: string[];
  /** Platform terpilih (OR di dalam dimensi). */
  p: string[];
  /** Tahun minimum, inklusif. */
  dari?: number;
  /** Tahun maksimum, inklusif. */
  sampai?: number;
  /** Urutan hasil; `baru` = tahun terbaru lebih dulu. */
  urut: 'baru' | 'lama' | 'judul';
}

export const EMPTY_FILTER: FilterState = { q: '', g: [], t: [], p: [], dari: undefined, sampai: undefined, urut: 'baru' };

export type SortKey = FilterState['urut'];

export interface FacetValue {
  value: string;
  count: number;
}

export interface DecadeFacet {
  decade: number;
  count: number;
}

export interface Facets {
  genres: FacetValue[];
  themes: FacetValue[];
  platforms: FacetValue[];
  decades: DecadeFacet[];
}
