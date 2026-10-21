/**
 * Teks overlay akhir ronde Breakout.
 *
 * Dipisah jadi fungsi murni karena hanya bisa diuji kalau tidak menempel pada
 * DOM: kalah dan tamat memakai judul serta isi yang berbeda, dan "tamat" hanya
 * terjadi setelah kelima level bersih — keadaan yang tidak praktis dipicu ulang
 * di browser setiap kali memverifikasi.
 */

export type RoundResult = 'won' | 'lost';

export interface OverlayStrings {
  /** Judul generik saat ronde berakhir karena kalah. */
  lostTitle: string;
  /** Judul saat kelima level bersih. */
  wonTitle: string;
  wonBody: string;
  /** Template isi saat kalah; placeholder `{level}` dan `{name}`. */
  lostBody: string;
}

export interface OverlayText {
  title: string;
  body: string;
}

/**
 * Susun judul dan isi overlay akhir ronde.
 *
 * `levelLabel` adalah teks kolom LEVEL apa adanya (mis. `"3/5"`), karena itu
 * yang dilihat pemain saat kalah. Kalau label tidak terbaca, level pertama
 * dipakai sebagai ganti supaya kalimatnya tetap utuh.
 */
export function resultOverlay(
  result: RoundResult,
  levelLabel: string,
  levelNames: string[],
  strings: OverlayStrings,
): OverlayText {
  if (result === 'won') {
    return { title: strings.wonTitle, body: strings.wonBody };
  }

  const parsed = Number.parseInt(levelLabel, 10);
  const index = Number.isFinite(parsed)
    ? Math.max(0, Math.min(levelNames.length - 1, parsed - 1))
    : 0;

  return {
    title: strings.lostTitle,
    body: strings.lostBody
      .replaceAll('{level}', String(index + 1))
      .replaceAll('{name}', levelNames[index] ?? ''),
  };
}

/**
 * Teks banner nama level/tahap; `index` 0-based.
 *
 * Dua placeholder nomor didukung karena dua game memakai kata yang berbeda:
 * Breakout menyebut "LEVEL", Memory menyebut "TAHAP". Mengganti keduanya
 * membuat satu fungsi bisa dipakai dua template tanpa cabang.
 */
export function levelBannerText(template: string, index: number, levelNames: string[]): string {
  return template
    .replaceAll('{level}', String(index + 1))
    .replaceAll('{stage}', String(index + 1))
    .replaceAll('{name}', levelNames[index] ?? '');
}
