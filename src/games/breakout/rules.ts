/**
 * Aturan & tuning Breakout GameIn.
 *
 * Angka referensi berasal dari hasil REA (`rea/breakout-neon-drift`,
 * `rea/breakout-breakwall`) lalu diadaptasi ke token GameIn — rasio, bukan
 * piksel tetap, supaya lapangan yang sama bekerja dari 320 px sampai 1600 px.
 *
 * Modul ini murni angka dan fungsi: aman diimpor di Node untuk test.
 */

/**
 * Kolom brick adaptif.
 *
 * 13 kolom dari rasio Breakwall (brick ≈ 6,4% lebar lapangan). Di layar
 * portrait 13 kolom membuat brick setinggi bola — tidak terbaca. Karena itu
 * portrait memakai 9 kolom, dan pola level dipotong simetris dari tengah.
 */
export function colsFor(fieldW: number, fieldH: number): number {
  return fieldW / fieldH < 0.85 ? 9 : 13;
}

/**
 * Rasio lapangan maksimum (lebar / tinggi).
 *
 * Di layar sangat lebar, lapangan yang mengikuti lebar kolom penuh akan jadi
 * pita tipis: bola menempuh jarak pendek dan brick jadi tidak terbaca. 1,52
 * adalah batas atasnya. Dipakai juga oleh controller untuk menghitung tinggi
 * yang dibutuhkan, supaya keduanya tidak bisa berbeda.
 */
export const FIELD_MAX_ASPECT = 1.52;

/**
 * Sisi terpendek lapangan yang masih digambar (px).
 *
 * Ini lantai darurat, bukan target. Lapangan selalu mengikuti ruang yang
 * tersedia; angka ini hanya mencegah kanvas berukuran nol atau negatif kalau
 * chrome halaman memakan seluruh layar.
 */
export const FIELD_MIN_SIDE = 120;

export const BRICK = {
  gapRatio: 0.0035, // × lebar lapangan
  marginXRatio: 0.018, // × lebar lapangan
  topRatio: 0.055, // × tinggi lapangan
  heightRatio: 0.6, // × lebar brick (balok terasa berisi, bukan pita)
  bevelRatio: 0.28, // × tinggi brick
} as const;

export const BALL = {
  // Radius dari LEBAR lapangan (Breakwall: 7 px / 590 px ≈ 0,6% radius).
  // Neon Drift memakai tinggi; tinggi 16:9 membuat bola terlalu besar di
  // portrait, jadi lebar lebih aman untuk dua orientasi.
  radiusRatio: 0.008,
  minRadius: 4.5,
  maxRadius: 11,
  speedRatio: 0.62, // × tinggi lapangan per detik
  levelScale: 0.06, // +6% per level
  hitScale: 0.02, // +2% tiap pukulan paddle
  maxHitScale: 1.55, // plafon (Neon Drift: 1,6×)
  launchSpread: 0.24, // ±rad dari vertikal (harus > asin(minHorizontalRatio))
  maxBounceAngle: Math.PI / 3, // 60° (Neon Drift: hit × π/3)
  minVerticalRatio: 0.3, // sudut tidak boleh nyaris datar
  minHorizontalRatio: 0.18, // sudut tidak boleh nyaris vertikal
  maxSubSteps: 16,
  dtClamp: 0.05,
} as const;

export const PADDLE = {
  widthRatio: 0.2, // × lebar lapangan (Breakwall 12,5%; dinaikkan untuk portrait)
  heightRatio: 0.04, // × tinggi lapangan
  minHeight: 17,
  maxHeightRatio: 0.055, // di portrait lapangan sangat jangkung → jangan jadi pita
  yRatio: 0.895, // Neon Drift: 85%; digeser turun supaya ruang reaksi cukup
  followLerp: 26, // kecepatan menyusul target
  maxSpeedRatio: 2.1, // × lebar lapangan per detik (batas gerak keyboard)
  minWidthRatio: 0.1, // lantai saat efek Narrow
  maxWidthRatio: 0.32, // plafon saat efek Wide
} as const;

/** Mekanik tanda tangan: Charge & Break. */
export const CHARGE = {
  max: 7, // brick hancur untuk mengisi penuh
} as const;

export const DROP = {
  chance: 0.12, // Neon Drift: 0,12
  fallRatio: 0.3, // × tinggi lapangan per detik
  sizeRatio: 0.028, // × lebar lapangan
  catchPadRatio: 0.7, // toleransi tangkap
} as const;

export type BoostKey = 'wide' | 'multi' | 'slow' | 'narrow';

export interface BoostDef {
  /** Durasi efek dalam detik; 0 berarti efek instan. */
  dur: number;
  /** Pengali lebar paddle. */
  widthMul?: number;
  /** Pengali kecepatan bola. */
  speedMul?: number;
  /** Jumlah bola tambahan (efek instan). */
  extra?: number;
  harmful: boolean;
  glyph: BoostKey;
}

/**
 * 4 boost, 1 merugikan.
 *
 * Pelajaran Breakwall: boost yang bisa merugikan membuat boost jadi keputusan,
 * bukan hadiah otomatis. `narrow` sengaja diberi warna peringatan.
 *
 * Label yang dibaca pemain TIDAK disimpan di sini: teks adalah urusan i18n,
 * dan engine hanya boleh berisi angka. UI mengambil label dari
 * `data-boost-<key>` pada elemen rail.
 */
export const BOOST: Record<BoostKey, BoostDef> = {
  wide: { dur: 12, widthMul: 1.35, harmful: false, glyph: 'wide' },
  multi: { dur: 0, extra: 2, harmful: false, glyph: 'multi' },
  slow: { dur: 10, speedMul: 0.72, harmful: false, glyph: 'slow' },
  narrow: { dur: 10, widthMul: 0.7, harmful: true, glyph: 'narrow' },
};

/** Urutan tampil chip boost di rail. */
export const BOOST_KEYS: BoostKey[] = ['wide', 'multi', 'slow', 'narrow'];

/** Boost yang punya durasi (bisa dihitung sisa waktunya). */
export type TimedBoostKey = 'wide' | 'slow' | 'narrow';

export const TIMED_BOOST_KEYS: TimedBoostKey[] = ['wide', 'slow', 'narrow'];

/** Bobot drop. `narrow` paling jarang supaya tidak jadi hukuman terus-menerus. */
export const DROP_WEIGHTS: Array<[BoostKey, number]> = [
  ['wide', 0.3],
  ['multi', 0.25],
  ['slow', 0.25],
  ['narrow', 0.2],
];

export const SCORE = {
  brick: 10, // per HP yang hancur
  comboStep: 0.2, // +0,2× per brick tanpa menyentuh paddle
  comboMax: 5, // Breakwall: maksimum 5×
  levelClear: 100, // × nomor level
  drop: 25,
  lifeBonus: 250, // per nyawa tersisa saat tamat
} as const;

export const LIVES_START = 3;

export interface LevelDef {
  /**
   * Grid 13 kolom: '.' kosong, '1'..'3' = HP brick.
   *
   * Kekerasan dikodekan warna (pelajaran Breakwall) — pemain belajar tanpa
   * teks. Level 9 kolom mengambil potongan tengah supaya pola tetap terbaca
   * di portrait.
   *
   * Nama level tidak disimpan di sini: nama adalah teks UI dan tinggal di
   * i18n (`game.levelNames`), supaya tidak ada dua sumber kebenaran.
   */
  rows: string[];
}

export const LEVELS: LevelDef[] = [
  {
    rows: [
      '1111111111111',
      '1111111111111',
      '.111111111111',
      '..1111111111.',
      '...111111111.',
    ],
  },
  {
    rows: ['2121212121212', '.212121212121', '2121212121212', '.212121212121'],
  },
  {
    rows: [
      '.....333.....',
      '....33333....',
      '...3222223...',
      '..322222223..',
      '.32111111123.',
    ],
  },
  {
    rows: [
      '2222222222222',
      '2111111111112',
      '2.11111111.12',
      '2.11.11.11.12',
      '...11...11...',
    ],
  },
  {
    rows: [
      '3333333333333',
      '.22222222222.',
      '..111111111..',
      '..111111111..',
      '...1111111...',
    ],
  },
];

/** Potong grid ke `cols` kolom, simetris dari tengah. */
export function cropRows(rows: string[], cols: number): string[] {
  if (cols >= 13) return rows.map((row) => row.slice(0, 13));
  const pad = Math.floor((13 - cols) / 2);
  return rows.map((row) => row.slice(pad, pad + cols));
}

/** Palet. Batu + lumut, aksen lime GameIn. */
export const COLORS = {
  stoneDeep: '#12150F',
  stoneBase: '#1D2219',
  stoneMid: '#272D21',
  stoneLight: '#343B2A',
  mossDeep: '#1B2E1A',
  mossBase: '#2C4726',
  mossLight: '#3F6233',
  lime: '#C6F24E',
  limeDim: '#8FBF33',
  limeDeep: '#5E8C20',
  warn: '#FF9F45',
  danger: '#FF5C5C',
  text: '#F3F6EF',
  muted: '#8E9C90',
  // Seam per tingkat kekerasan: dingin → hangat → bahaya.
  hp1: '#8FBF33',
  hp2: '#E0A93B',
  hp3: '#E2603F',
} as const;

/** Warna seam untuk brick dengan `hp` sisa. */
export function seamFor(hp: number): string {
  if (hp >= 3) return COLORS.hp3;
  if (hp === 2) return COLORS.hp2;
  return COLORS.hp1;
}
