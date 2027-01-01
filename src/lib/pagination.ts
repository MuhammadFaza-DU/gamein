/** Jumlah kartu per halaman katalog dan koleksi. */
export const PAGE_SIZE = 20;

/** Jumlah halaman yang dibutuhkan untuk `total` item. */
export function pageCount(total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.ceil(total / PAGE_SIZE);
}

/** Menjaga nomor halaman tetap di rentang 1..pages (1 bila belum ada data). */
export function clampPage(page: number, pages: number): number {
  if (pages <= 0) return 1;
  if (!Number.isFinite(page)) return 1;
  const rounded = Math.floor(page);
  if (rounded < 1) return 1;
  if (rounded > pages) return pages;
  return rounded;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  total: number;
  pages: number;
}

export function pageRange(page: PageResult<unknown>) {
  const first = page.items.length ? (page.page - 1) * PAGE_SIZE + 1 : 0;
  const last = first ? first + page.items.length - 1 : 0;
  return {first, last, final: last > 0 && page.page === page.pages};
}

/** Memotong daftar menjadi satu halaman. */
export function paginate<T>(items: T[], page: number, perPage: number = PAGE_SIZE): PageResult<T> {
  const total = items.length;
  const pages = perPage > 0 ? Math.ceil(total / perPage) : 0;
  const safePage = clampPage(page, pages);
  const start = (safePage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page: safePage,
    total,
    pages,
  };
}

/**
 * Nomor halaman untuk navigasi: selalu memuat halaman 1, halaman terakhir,
 * halaman aktif, dan dua tetangga di tiap sisi. Lompatan diganti `'gap'`.
 * Hasil maksimum 9 entri.
 */
export function pageLinks(page: number, pages: number, max: number = 9): Array<number | 'gap'> {
  if (pages <= 0) return [];
  if (pages <= max) return Array.from({ length: pages }, (_, index) => index + 1);

  const current = clampPage(page, pages);
  const keep = new Set<number>([1, pages]);
  for (let offset = -2; offset <= 2; offset += 1) {
    const value = current + offset;
    if (value >= 1 && value <= pages) keep.add(value);
  }

  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous && value - previous > 1) out.push('gap');
    out.push(value);
    previous = value;
  }
  return out;
}
