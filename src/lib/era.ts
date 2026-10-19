/**
 * Logika era/dekade yang murni (tanpa impor data), supaya bisa dipakai
 * renderer kartu di browser tanpa ikut membawa dataset.
 */

export const ERA_DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] as const;

export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** Token warna era untuk art kartu; di-clamp ke rentang era yang ada. */
export function eraTokenOf(year: number): `era-${number}` {
  const first = ERA_DECADES[0];
  const last = ERA_DECADES[ERA_DECADES.length - 1];
  const clamped = Math.min(Math.max(decadeOf(year), first), last);
  return `era-${clamped}`;
}
