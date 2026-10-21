/**
 * Aturan & tuning Memory GameIn.
 *
 * Angka dari hasil REA (rea/memory-kiloo-pair-up), lalu diadaptasi:
 *   FLIPMS 300 · WRONGMS 820 · MATCH 360 · pengali ×1→×3 · bonus efisiensi 1200
 *
 * Yang TIDAK diambil: mode timed/daily/2 pemain. Satu mode, kualitas maksimal.
 */

/** Durasi animasi & kunci papan (ms). */
export const TIMING = {
  flip: 300,        // REA: FLIPMS
  matchHold: 360,   // REA: FLIPMS + 60 — pendek, pemain tak perlu menghafal lagi
  wrongHold: 820,   // REA: WRONGMS — panjang, pemain justru butuh waktu menghafal
  traceFade: 7000,  // jejak ingatan memudar: cermin ingatan yang melemah
  traceFull: 0.72,  // opasitas awal jejak (harus jelas: ini mekanik utama)
  dealStagger: 26,  // jeda antar kartu saat dibagikan (ms)
  revealHold: 900,  // jeda saat papan dibuka penuh sebelum ronde mulai
};

/**
 * 8 tahap. `cols` adalah orientasi LANDSCAPE; portrait memilih bentuk sendiri
 * lewat `bestShape()`. Semua jumlah kartu genap.
 *
 * Nama tahap TIDAK disimpan di sini: nama adalah teks UI dan tinggal di i18n
 * (`game.stageNames`), supaya tidak ada dua sumber kebenaran.
 */
export const STAGES: Array<{ cols: number; rows: number }> = [
  { cols: 4, rows: 3 },
  { cols: 4, rows: 4 },
  { cols: 5, rows: 4 },
  { cols: 6, rows: 4 },
  { cols: 6, rows: 5 },
  { cols: 6, rows: 6 },
  { cols: 7, rows: 6 },
  { cols: 8, rows: 6 },
];

/** Hanya tahap terakhir memakai timer (keputusan user). */
export const TIMED_STAGE = STAGES.length - 1;
export const TIMER_MS = 180000;

export const SCORE = {
  pair: 100,
  streakStep: 0.5,
  streakMax: 4,      // pengali mentok ×3 pada streak ke-5
  efficiency: 1200,  // bonus maksimum saat tiap kartu dibuka tepat sekali
};

/** Ukuran kartu relatif terhadap sel grid. */
export const CARD = {
  fillW: 0.965,     // kartu mengisi 96,5% lebar sel
  fillH: 0.945,     // dan 94,5% tinggi sel
  radius: 0.075,    // × lebar kartu
  liftRatio: 0.030, // kartu terangkat saat dibuka (× tinggi kartu)
  shadowRatio: 0.10,
  inset: 0.045,     // bingkai specimen di dalam kartu

  // Batas rasio tinggi/lebar kartu. Di luar rentang ini kartu terlihat seperti
  // pintu (terlalu jangkung) atau banner (terlalu melebar).
  //
  // PENTING: pengunci rasio hanya boleh MENYUSUTKAN sisi yang berlebih.
  // Kalau ia membesarkan sisi lain, papan bisa meluber keluar bidang gambar —
  // itu penyebab baris kartu terpotong di tahap 2, 3, 5, dan 7.
  minRatio: 0.66,
  maxRatio: 1.42,
};

export const FLIP = {
  dur: 300,
  // Kartu berputar pada sumbu Y. Perspektif lemah supaya tetap terbaca.
  depth: 0.16,
};

/** Palet herbarium: kertas tua, tinta cokelat, wash tanaman kering. */
export const COLORS = {
  ink: '#0B100D',
  ink2: '#10150F',
  table: '#161C14',
  tableDeep: '#0F130E',

  paper: '#EFE6CC',
  paperWarm: '#E6DAB9',
  paperEdge: '#C9B98F',
  paperShade: '#D6C8A2',

  inkBrown: '#3B2F23',
  inkSoft: 'rgba(59, 47, 35, 0.52)',

  backPaper: '#2A3324',
  backPaperDeep: '#1E2619',
  backInk: 'rgba(198, 242, 78, 0.34)',

  lime: '#C6F24E',
  limeDim: '#8FBF33',
  gold: '#FFC65C',
  text: '#F3F6EF',
  muted: '#8E9C90',
  danger: '#FF5C5C',
};

/**
 * Wash untuk ilustrasi botani.
 * Spesimen kering: zaitun, oker, karat, mawar berdebu, sage. Tidak ada hijau cerah.
 */
export const WASH = {
  sage: 'rgba(138, 155, 106, 0.52)',
  sageDeep: 'rgba(104, 124, 82, 0.58)',
  olive: 'rgba(154, 155, 106, 0.54)',
  ochre: 'rgba(201, 169, 97, 0.56)',
  rust: 'rgba(181, 121, 74, 0.52)',
  rose: 'rgba(192, 138, 130, 0.52)',
  moss: 'rgba(108, 128, 84, 0.58)',
  bark: 'rgba(122, 96, 68, 0.50)',
  plum: 'rgba(138, 106, 118, 0.50)',
};

/**
 * 24 simbol botani. `draw` ada di symbols.js.
 * `accent` menentukan warna wash utama, supaya tiap kartu punya nada sendiri
 * dan mudah dibedakan meski dilihat sekilas.
 */
export const SYMBOLS = [
  { id: 'daun', label: 'Daun', accent: 'sage' },
  { id: 'pakis', label: 'Pakis', accent: 'moss' },
  { id: 'semanggi', label: 'Semanggi', accent: 'sageDeep' },
  { id: 'bunga5', label: 'Bunga Lima', accent: 'rose' },
  { id: 'matahari', label: 'Matahari', accent: 'ochre' },
  { id: 'jamur', label: 'Jamur', accent: 'rust' },
  { id: 'kerang', label: 'Kerang Kayu', accent: 'bark' },
  { id: 'biji', label: 'Biji', accent: 'ochre' },
  { id: 'apel', label: 'Apel', accent: 'rust' },
  { id: 'beri', label: 'Beri', accent: 'plum' },
  { id: 'rumput', label: 'Rumput', accent: 'olive' },
  { id: 'kaktus', label: 'Kaktus', accent: 'sageDeep' },
  { id: 'teratai', label: 'Teratai', accent: 'rose' },
  { id: 'lonceng', label: 'Lonceng', accent: 'plum' },
  { id: 'maple', label: 'Maple', accent: 'ochre' },
  { id: 'tunas', label: 'Tunas', accent: 'sage' },
  { id: 'kerucut', label: 'Kerucut', accent: 'bark' },
  { id: 'dandelion', label: 'Dandelion', accent: 'sage' },
  { id: 'bambu', label: 'Bambu', accent: 'olive' },
  { id: 'gandum', label: 'Gandum', accent: 'ochre' },
  { id: 'tulip', label: 'Tulip', accent: 'rust' },
  { id: 'labu', label: 'Labu', accent: 'moss' },
  { id: 'sakura', label: 'Sakura', accent: 'rose' },
  { id: 'akar', label: 'Akar', accent: 'bark' },
];

/**
 * Jarak antar kartu sebagai fraksi sel.
 *
 * Satu sumber untuk `bestShape()`, `layout()`, `cardPos()`, dan `hitTest()`.
 * Versi sebelumnya menulis rumus ini di empat tempat dengan angka yang tidak
 * selalu sama — `bestShape` memakai 0,038 untuk 36 kartu padahal `layout`
 * memakai 0,030, sehingga bentuk yang "menang" tidak cocok dengan bentuk yang
 * benar-benar digambar.
 */
export function gapFracFor(cards: number): number {
  return cards > 30 ? 0.03 : 0.038;
}

/**
 * Ukuran kartu untuk bentuk grid tertentu pada ruang tertentu.
 *
 * Ini SATU-SATUNYA tempat rumus ukuran kartu hidup. `layout()` memakainya untuk
 * menggambar, `bestShape()` memakainya untuk menilai. Karena keduanya memanggil
 * fungsi yang sama, mustahil berbeda pendapat.
 */
export interface CardSize {
  cardW: number;
  cardH: number;
  cellW: number;
  cellH: number;
}

export function cardSizeFor(
  cols: number,
  rows: number,
  availW: number,
  availH: number,
  gapFrac: number,
): CardSize {
  const cellW = availW / (cols + (cols - 1) * gapFrac);
  const cellH = availH / (rows + (rows - 1) * gapFrac);

  let cardW = cellW * CARD.fillW;
  let cardH = cellH * CARD.fillH;

  // Pengunci rasio HANYA menyusutkan sisi yang berlebih.
  //
  // Versi sebelumnya menulis `cardH = cardW * 0.62` saat kartu terlalu melebar —
  // itu MEMBESARKAN tinggi kartu, sehingga papan 4×4 meluber 84 px ke bawah pada
  // 1366×768 dan baris terbawah terpotong (begitu juga tahap 3, 5, dan 7).
  // Menyusutkan sisi yang berlebih tidak pernah bisa membuat papan keluar bidang.
  const ratio = cardH / cardW;
  if (ratio > CARD.maxRatio) cardH = cardW * CARD.maxRatio;
  else if (ratio < CARD.minRatio) cardW = cardH / CARD.minRatio;

  return { cardW, cardH, cellW, cellH };
}

/**
 * Pilih bentuk grid terbaik untuk `cards` kartu pada ruang tertentu.
 *
 * Pendekatan lama memakai tabel hardcode per orientasi; hasilnya salah — papan
 * 3×4 di 390×844 menyisakan 41% tinggi layar kosong, sedangkan 4×3 membuat
 * kartu justru lebih kecil. Solusi benar: coba SEMUA pasangan faktor, hitung
 * ukuran kartu yang dihasilkan, pilih yang terbaik. Tidak ada tebakan.
 *
 * Skor = LUAS kartu, bukan sisi terpendek. Luas paling dekat dengan apa yang
 * dilihat pemain: bidang yang tersedia untuk ilustrasi. Memakai sisi terpendek
 * membuat bentuk 9×4 kalah dari 6×6 padahal ilustrasinya justru lebih besar.
 */
export interface GridShape {
  cols: number;
  rows: number;
  cards: number;
  pairs: number;
}

export function bestShape(cards: number, availW: number, availH: number): GridShape {
  const gapFrac = gapFracFor(cards);

  let best: { cols: number; rows: number } | null = null;
  let bestArea = 0;

  for (let cols = 1; cols <= cards; cols++) {
    if (cards % cols !== 0) continue;
    const rows = cards / cols;

    // Jangan biarkan bentuk terlalu ekstrem (pita tipis) — sulit dipindai mata.
    const ratio = cols / rows;
    if (ratio > 2.2 || ratio < 1 / 2.2) continue;

    const { cardW, cardH } = cardSizeFor(cols, rows, availW, availH, gapFrac);
    const area = cardW * cardH;

    // Seri: bentuk yang ditemukan lebih dulu (kolom lebih sedikit) dipertahankan,
    // supaya papan tidak tiba-tiba jadi memanjang karena selisih sepersekian px.
    if (area > bestArea * 1.02) {
      bestArea = area;
      best = { cols, rows };
    }
  }

  if (!best) {
    // Fallback: bentuk paling persegi.
    const side = Math.round(Math.sqrt(cards));
    best = { cols: side, rows: Math.ceil(cards / side) };
  }

  return { cols: best.cols, rows: best.rows, cards, pairs: cards / 2 };
}

/** Grid untuk orientasi tertentu, tanpa info ruang (dipakai test & fallback). */
export function gridFor(stageIndex: number, portrait: boolean): GridShape {
  const s = STAGES[stageIndex] || STAGES[0];
  const cards = s.cols * s.rows;

  if (!portrait) {
    return { cols: s.cols, rows: s.rows, cards, pairs: cards / 2 };
  }

  // Tanpa dimensi nyata, pakai rasio layar jangkung tipikal (390×760).
  const shape = bestShape(cards, 374, 700);
  return { cols: shape.cols, rows: shape.rows, cards, pairs: cards / 2 };
}

/** Pengali skor dari streak (REA: 1 + 0,5 × min(streak−1, 4)). */
export function multiplierFor(streak: number): number {
  const step = Math.min(Math.max(0, streak - 1), SCORE.streakMax);
  return 1 + SCORE.streakStep * step;
}

/** Bonus efisiensi (REA: 1200 × perfect / max(perfect, flips)). */
export function efficiencyBonus(pairs: number, flips: number): number {
  const perfect = pairs * 2;
  if (flips <= 0) return 0;
  return Math.round(SCORE.efficiency * perfect / Math.max(perfect, flips));
}

/** PRNG ter-seed — supaya pengacakan bisa diulang untuk pengujian. */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** FNV-1a 32-bit (REA: strSeed). */
export function strSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Kekuatan Jejak Ingatan untuk sebuah kartu, 0..1.
 *
 * Fungsi murni: dipakai mesin (untuk logika) DAN renderer (untuk menggambar),
 * jadi keduanya mustahil berbeda pendapat soal seberapa kuat jejaknya.
 */
/** Bagian dari kartu yang dibutuhkan untuk menghitung kekuatan jejak. */
export interface TraceCarrier {
  traceSym: string | null;
  traceAt: number;
}

export function traceStrength(card: TraceCarrier | null | undefined, now: number): number {
  if (!card || !card.traceSym) return 0;
  const age = now - card.traceAt;
  if (age < 0 || age >= TIMING.traceFade) return 0;
  return 1 - age / TIMING.traceFade;
}
