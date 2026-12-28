/**
 * Renderer Memory GameIn — kanvas 2D, tanpa aset eksternal.
 *
 * Arah visual: meja herbarium. Kertas tua, tinta cokelat, wash tanaman kering.
 * Kartu dibalik pada sumbu Y (perspektif 3D), terangkat sedikit saat berputar.
 *
 * Yang di-cache:
 *   paperFace / paperBack  → sekali per ukuran kartu
 *   symbolSprite           → sekali per (simbol, ukuran)
 * Per frame hanya komposisi drawImage, jadi papan 48 kartu tetap ringan.
 */

import { COLORS, CARD, TIMING, cardSizeFor, gapFracFor, traceStrength } from './rules';
import { paintSymbol } from './symbols';
import type { Card, MemoryState } from './engine';

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

/** Hash deterministik: tekstur & tilt tidak boleh berubah antar frame. */
function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  grav: number;
}

export interface MemoryRenderer {
  layout(availW: number, availH: number, c: number, r: number): { width: number; height: number };
  cardPos(i: number): { x: number; y: number };
  cardCenter(i: number): { x: number; y: number } | null;
  hitTest(x: number, y: number): number;
  draw(state: MemoryState, cursor?: number): void;
  burstAt(x: number, y: number, color: string, count?: number, spread?: number): void;
  updateParticles(dt: number): void;
  clearParticles(): void;
  destroy(): void;
  readonly size: { w: number; h: number };
  readonly reduced: boolean;
  readonly particleCount: number;
  readonly cardSize: { w: number; h: number };
  /** Ukuran papan kartu (tanpa margin meja). Dipakai controller untuk memeluk kanvas. */
  readonly boardSize: { w: number; h: number };
}

export function createRenderer(canvas: HTMLCanvasElement): MemoryRenderer {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Canvas 2D tidak tersedia');
  // Anotasi eksplisit: penyempitan `!context` tidak terbawa ke dalam closure.
  const ctx: CanvasRenderingContext2D = context;

  let fieldW = 0;
  let fieldH = 0;
  let dpr = 1;
  let reduced = false;

  const mq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  reduced = mq?.matches ?? false;
  const onMotionChange = (event: MediaQueryListEvent): void => {
    reduced = event.matches;
  };
  mq?.addEventListener('change', onMotionChange);

  // Geometri papan
  let cols = 4;
  let rows = 3;
  let cell = 60;
  let cardW = 54;
  let cardH = 54;
  let boardX = 0;
  let boardY = 0;
  let boardW = 0;
  let boardH = 0;
  // Jarak antar kartu sebagai fraksi sel. Disimpan, bukan dihitung ulang di
  // tiga tempat — dulu `cardPos()` dan `hitTest()` menyalin rumusnya sendiri,
  // sehingga satu perubahan di `layout()` bisa membuat klik meleset.
  let gapFrac = 0.038;

  let table: HTMLCanvasElement | null = null;
  const faceCache = new Map();
  const backCache = new Map();
  const symCache = new Map();
  let particles: Particle[] = [];

  /* ---------------- Layout ---------------- */

  function layout(availW: number, availH: number, c: number, r: number) {
    cols = Math.max(1, c);
    rows = Math.max(1, r);

    const w = Math.max(200, availW);
    const h = Math.max(200, availH);

    gapFrac = gapFracFor(cols * rows);

    // Ukuran kartu dihitung oleh `cardSizeFor()` di rules.js — fungsi yang SAMA
    // yang dipakai `bestShape()` untuk memilih bentuk grid. Dulu rumusnya
    // disalin di sini, sehingga bentuk yang dipilih bisa tidak cocok dengan
    // bentuk yang benar-benar digambar.
    const size = cardSizeFor(cols, rows, w, h, gapFrac);
    cardW = Math.max(16, size.cardW);
    cardH = Math.max(16, size.cardH);

    // Sel mengikuti ukuran kartu supaya jarak antar kartu konsisten.
    const gapX = (cardW / CARD.fillW) * gapFrac;
    const gapY = (cardH / CARD.fillH) * gapFrac;
    const stepX = cardW + gapX;
    const stepY = cardH + gapY;

    boardW = cardW * cols + gapX * (cols - 1);
    boardH = cardH * rows + gapY * (rows - 1);
    boardX = (w - boardW) / 2;
    boardY = (h - boardH) / 2;

    // `cell` hanya dipakai untuk hit-test; simpan sebagai sel efektif.
    cell = Math.max(stepX, stepY);

    fieldW = Math.floor(w);
    fieldH = Math.floor(h);

    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(fieldW * dpr);
    canvas.height = Math.round(fieldH * dpr);
    canvas.style.width = `${fieldW}px`;
    canvas.style.height = `${fieldH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    table = null;
    faceCache.clear();
    backCache.clear();
    symCache.clear();

    return { width: fieldW, height: fieldH };
  }

  /** Posisi kiri-atas kartu ke-i. */
  function cardPos(i: number) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const gapX = (cardW / CARD.fillW) * gapFrac;
    const gapY = (cardH / CARD.fillH) * gapFrac;
    return {
      x: boardX + c * (cardW + gapX),
      y: boardY + r * (cardH + gapY),
    };
  }

  /** Titik tengah kartu ke-i, dalam koordinat lapangan. */
  function cardCenter(i: number) {
    const p = cardPos(i);
    return { x: p.x + cardW / 2, y: p.y + cardH / 2 };
  }

  /** Kartu mana yang berada di titik (x, y)? -1 kalau tidak ada. */
  function hitTest(x: number, y: number): number {
    const gapX = (cardW / CARD.fillW) * gapFrac;
    const gapY = (cardH / CARD.fillH) * gapFrac;
    const stepX = cardW + gapX;
    const stepY = cardH + gapY;

    const c = Math.floor((x - boardX) / stepX);
    const r = Math.floor((y - boardY) / stepY);
    if (c < 0 || c >= cols || r < 0 || r >= rows) return -1;
    return r * cols + c;
  }

  /* ---------------- Meja ---------------- */

  function buildTable(): void {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(fieldW * dpr));
    c.height = Math.max(1, Math.round(fieldH * dpr));
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dasar meja: hijau tua, bukan hitam
    const base = g.createRadialGradient(
      fieldW * 0.5, fieldH * 0.34, 0,
      fieldW * 0.5, fieldH * 0.5, Math.max(fieldW, fieldH) * 0.88,
    );
    base.addColorStop(0, '#2A3625');
    base.addColorStop(0.45, '#20291C');
    base.addColorStop(1, '#131811');
    g.fillStyle = base;
    g.fillRect(0, 0, fieldW, fieldH);

    // Serat kain felt: dua arah, cukup terlihat supaya tidak terbaca sebagai
    // bidang datar, tapi tidak sampai mengganggu kartu.
    const fibers = Math.round((fieldW * fieldH) / 420);
    for (let i = 0; i < fibers; i++) {
      const x = hash2(i, 1, 17) * fieldW;
      const y = hash2(i, 2, 17) * fieldH;
      const horiz = hash2(i, 7, 17) > 0.42;
      const len = 8 + hash2(i, 3, 17) * 46;
      g.strokeStyle = hash2(i, 4, 17) > 0.48
        ? 'rgba(168, 190, 146, 0.055)'
        : 'rgba(0, 0, 0, 0.14)';
      g.lineWidth = 0.6 + hash2(i, 5, 17) * 0.9;
      g.beginPath();
      g.moveTo(x, y);
      if (horiz) g.lineTo(x + len, y + (hash2(i, 6, 17) - 0.5) * 2);
      else g.lineTo(x + (hash2(i, 6, 17) - 0.5) * 2, y + len);
      g.stroke();
    }

    // Noda lembap: memberi kedalaman, bukan bercak acak
    const patches = 7;
    for (let i = 0; i < patches; i++) {
      const px = hash2(i, 41, 19) * fieldW;
      const py = hash2(i, 42, 19) * fieldH;
      const pr = (0.10 + hash2(i, 43, 19) * 0.18) * Math.min(fieldW, fieldH);
      const rg = g.createRadialGradient(px, py, 0, px, py, pr);
      rg.addColorStop(0, 'rgba(120, 148, 96, 0.055)');
      rg.addColorStop(1, 'rgba(120, 148, 96, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(px, py, pr, 0, Math.PI * 2);
      g.fill();
    }

    // Bayangan lembut di bawah area papan
    const pad = cell * 0.5;
    const shade = g.createLinearGradient(0, boardY - pad, 0, boardY + cell * rows + pad);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(0.5, 'rgba(0,0,0,0.20)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(boardX - pad, boardY - pad, cell * cols + pad * 2, cell * rows + pad * 2);

    // Cahaya dari atas-tengah: satu sumber, seperti lampu meja
    const key = g.createRadialGradient(
      fieldW * 0.5, -fieldH * 0.18, 0,
      fieldW * 0.5, -fieldH * 0.18, fieldH * 1.15,
    );
    key.addColorStop(0, 'rgba(226, 238, 206, 0.075)');
    key.addColorStop(0.5, 'rgba(226, 238, 206, 0.02)');
    key.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = key;
    g.fillRect(0, 0, fieldW, fieldH);

    // Vignette
    const vg = g.createRadialGradient(
      fieldW / 2, fieldH / 2, Math.min(fieldW, fieldH) * 0.34,
      fieldW / 2, fieldH / 2, Math.max(fieldW, fieldH) * 0.82,
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.46)');
    g.fillStyle = vg;
    g.fillRect(0, 0, fieldW, fieldH);

    table = c;
  }

  /* ---------------- Kertas ---------------- */

  /** Tekstur kertas tua + bingkai spesimen. Dipakai sisi depan kartu. */
  function buildFacePaper(w: number, h: number, radius: number) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    const g = c.getContext('2d');
    if (!g) return c;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dasar kertas
    const base = g.createLinearGradient(0, 0, w * 0.3, h);
    base.addColorStop(0, COLORS.paper);
    base.addColorStop(0.55, COLORS.paperWarm);
    base.addColorStop(1, COLORS.paperShade);
    roundRect(g, 0, 0, w, h, radius);
    g.fillStyle = base;
    g.fill();

    g.save();
    roundRect(g, 0, 0, w, h, radius);
    g.clip();

    // Serat kertas
    const fibers = Math.max(14, Math.round(w * h / 26));
    for (let i = 0; i < fibers; i++) {
      const x = hash2(i, 11, 41) * w;
      const y = hash2(i, 12, 41) * h;
      const len = 2 + hash2(i, 13, 41) * (w * 0.22);
      const a = hash2(i, 14, 41) * Math.PI * 2;
      g.strokeStyle = hash2(i, 15, 41) > 0.55
        ? 'rgba(255, 252, 240, 0.32)'
        : 'rgba(150, 128, 92, 0.14)';
      g.lineWidth = 0.5 + hash2(i, 16, 41) * 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }

    // Bercak usia
    const spots = Math.max(2, Math.round((w * h) / 2600));
    for (let i = 0; i < spots; i++) {
      const x = hash2(i, 21, 43) * w;
      const y = hash2(i, 22, 43) * h;
      const r = (0.05 + hash2(i, 23, 43) * 0.13) * Math.min(w, h);
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(168, 140, 92, 0.14)');
      rg.addColorStop(1, 'rgba(168, 140, 92, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // Bayangan tepi: kertas melengkung sedikit
    const edge = g.createLinearGradient(0, 0, 0, h);
    edge.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    edge.addColorStop(0.12, 'rgba(255, 255, 255, 0)');
    edge.addColorStop(0.88, 'rgba(120, 98, 64, 0)');
    edge.addColorStop(1, 'rgba(120, 98, 64, 0.20)');
    g.fillStyle = edge;
    g.fillRect(0, 0, w, h);

    g.restore();

    // Bingkai spesimen: garis ganda tipis
    const inset = Math.max(2, w * CARD.inset * 0.55);
    g.strokeStyle = 'rgba(59, 47, 35, 0.42)';
    g.lineWidth = Math.max(0.8, w * 0.010);
    roundRect(g, inset, inset, w - inset * 2, h - inset * 2, Math.max(1, radius * 0.5));
    g.stroke();

    g.strokeStyle = 'rgba(59, 47, 35, 0.20)';
    g.lineWidth = Math.max(0.6, w * 0.006);
    const inset2 = inset + Math.max(2, w * 0.022);
    roundRect(g, inset2, inset2, w - inset2 * 2, h - inset2 * 2, Math.max(1, radius * 0.4));
    g.stroke();

    // Tepi luar kartu
    roundRect(g, 0.5, 0.5, w - 1, h - 1, radius);
    g.strokeStyle = 'rgba(92, 74, 48, 0.55)';
    g.lineWidth = 1;
    g.stroke();

    return c;
  }

  /** Punggung kartu: kertas lebih gelap dengan satu emblem, bukan motif berulang. */
  function buildBackPaper(w: number, h: number, radius: number) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    const g = c.getContext('2d');
    if (!g) return c;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const base = g.createLinearGradient(0, 0, w * 0.4, h);
    base.addColorStop(0, COLORS.backPaper);
    base.addColorStop(1, COLORS.backPaperDeep);
    roundRect(g, 0, 0, w, h, radius);
    g.fillStyle = base;
    g.fill();

    g.save();
    roundRect(g, 0, 0, w, h, radius);
    g.clip();

    // Serat halus diagonal: tekstur kertas, bukan motif.
    // Versi pertama memakai kisi daun berulang; hasilnya ramai dan terbaca
    // seperti wallpaper murah, bukan punggung kartu.
    const fibers = Math.max(20, Math.round((w * h) / 90));
    for (let i = 0; i < fibers; i++) {
      const x = hash2(i, 31, 63) * w;
      const y = hash2(i, 32, 63) * h;
      const len = 3 + hash2(i, 33, 63) * (w * 0.30);
      const a = Math.PI * 0.25 + (hash2(i, 34, 63) - 0.5) * 0.5;
      g.strokeStyle = hash2(i, 35, 63) > 0.5
        ? 'rgba(198, 242, 78, 0.045)'
        : 'rgba(0, 0, 0, 0.20)';
      g.lineWidth = 0.5 + hash2(i, 36, 63) * 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }

    // Cahaya diagonal
    const sheen = g.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);

    // Emblem tengah: satu daun tunggal dalam lingkaran tipis.
    // Satu elemen kuat lebih baik daripada banyak elemen lemah.
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.155;

    g.strokeStyle = 'rgba(198, 242, 78, 0.22)';
    g.lineWidth = Math.max(0.8, w * 0.008);
    g.beginPath();
    g.arc(cx, cy, r * 1.62, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(198, 242, 78, 0.13)';
    g.lineWidth = Math.max(0.6, w * 0.005);
    g.beginPath();
    g.arc(cx, cy, r * 1.92, 0, Math.PI * 2);
    g.stroke();

    // Daun
    g.beginPath();
    g.moveTo(cx, cy + r);
    g.quadraticCurveTo(cx - r * 0.92, cy + r * 0.06, cx, cy - r);
    g.quadraticCurveTo(cx + r * 0.92, cy + r * 0.06, cx, cy + r);
    g.closePath();
    g.fillStyle = 'rgba(198, 242, 78, 0.16)';
    g.fill();
    g.strokeStyle = 'rgba(198, 242, 78, 0.30)';
    g.lineWidth = Math.max(0.8, w * 0.007);
    g.stroke();

    // Urat daun
    g.strokeStyle = 'rgba(198, 242, 78, 0.24)';
    g.lineWidth = Math.max(0.5, w * 0.005);
    g.beginPath();
    g.moveTo(cx, cy + r * 0.92);
    g.lineTo(cx, cy - r * 0.88);
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      const y = cy + r * 0.92 - t * r * 1.7;
      const l = r * 0.34 * (1 - Math.abs(t - 0.5) * 1.2);
      g.moveTo(cx, y); g.lineTo(cx - l, y - l * 0.7);
      g.moveTo(cx, y); g.lineTo(cx + l, y - l * 0.7);
    }
    g.stroke();

    g.restore();

    // Bingkai ganda tipis
    const inset = Math.max(2, w * CARD.inset * 0.55);
    g.strokeStyle = 'rgba(198, 242, 78, 0.22)';
    g.lineWidth = Math.max(0.8, w * 0.009);
    roundRect(g, inset, inset, w - inset * 2, h - inset * 2, Math.max(1, radius * 0.5));
    g.stroke();

    roundRect(g, 0.5, 0.5, w - 1, h - 1, radius);
    g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    g.lineWidth = 1;
    g.stroke();

    return c;
  }

  /** Sprite simbol, cache per (id, ukuran). */
  function symbolSprite(id: string, size: number) {
    const key = `${id}|${Math.round(size)}`;
    const cached = symCache.get(key);
    if (cached) return cached;

    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(size * dpr));
    c.height = Math.max(1, Math.round(size * dpr));
    const g = c.getContext('2d');
    if (!g) return c;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintSymbol(g, id, size);
    symCache.set(key, c);
    return c;
  }

  /* ---------------- Partikel ---------------- */

  function burstAt(x: number, y: number, color: string, count = 8, spread = 1): void {
    if (reduced) count = Math.min(count, 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (24 + Math.random() * 90) * spread;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 18,
        life: 0,
        max: 0.42 + Math.random() * 0.42,
        size: 1.1 + Math.random() * 2.2,
        color,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 7,
        grav: 120,
      });
    }
  }

  function updateParticles(dt: number): void {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  function drawParticles(): void {
    for (const p of particles) {
      const t = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      const s = p.size * (1 - t * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ---------------- Kartu ---------------- */

  /** Progres balik 0..1. */
  function flipProgress(card: Card, now: number) {
    if (card.flipAt < 0) return card.faceUp ? 1 : 0;
    const t = (now - card.flipAt) / TIMING.flip;
    if (t >= 1) return card.faceUp ? 1 : 0;
    return clamp(t, 0, 1);
  }

  function drawCard(card: Card, now: number): void {
    const pos = cardPos(card.i);
    const radius = Math.max(2, cardW * CARD.radius);

    // Kemunculan kartu (dibagikan satu per satu)
    const dealT = (now - card.dealAt) / TIMING.flip;
    if (dealT < 0) return;
    const dealScale = reduced ? 1 : easeOut(clamp(dealT, 0, 1));
    if (dealScale <= 0.001) return;

    // Tilt kecil per kartu — kesan kartu sungguhan di meja.
    const tilt = reduced ? 0 : (hash2(card.i, 7, 91) - 0.5) * 0.055;

    const fp = flipProgress(card, now);
    const showFront = card.faceUp;

    // Skala X: 1 → 0 → 1 (kartu berputar pada sumbu Y)
    const flipScale = reduced ? 1 : Math.abs(Math.cos(fp * Math.PI));
    const flipActive = fp > 0 && fp < 1;

    // Kartu terangkat saat berputar
    const lift = reduced || !flipActive ? 0 : Math.sin(fp * Math.PI) * cardH * CARD.liftRatio;

    const cx = pos.x + cardW / 2;
    const cy = pos.y + cardH / 2;

    // Tekanan spesimen: kartu cocok sedikit tenggelam ke meja
    const matched = card.matched;
    const pressT = matched ? clamp((now - card.matchAt) / 260, 0, 1) : 0;
    const press = matched ? 1 - easeOut(pressT) * 0.06 : 0;

    const sx = flipScale * dealScale * (matched ? press : 1);
    const sy = dealScale * (matched ? press : 1);

    if (sx < 0.004) {
      // Di tengah putaran: gambar tepi tipis supaya tidak "hilang"
      ctx.save();
      ctx.translate(cx, cy - lift);
      ctx.rotate(tilt);
      ctx.fillStyle = 'rgba(60, 52, 38, 0.85)';
      ctx.fillRect(-0.7, -cardH / 2, 1.4, cardH);
      ctx.restore();
      return;
    }

    // Bayangan di meja
    const shadowOff = cardH * CARD.shadowRatio * (1 - (lift / (cardH * CARD.liftRatio || 1)) * 0.4);
    ctx.save();
    ctx.globalAlpha = matched ? 0.20 : 0.34;
    ctx.fillStyle = '#000000';
    roundRect(
      ctx,
      pos.x + cardW * 0.03,
      pos.y + shadowOff * 0.9,
      cardW * 0.94,
      cardH * 0.94,
      radius,
    );
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy - lift);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);

    const w = cardW;
    const h = cardH;
    const ox = -w / 2;
    const oy = -h / 2;

    if (showFront) {
      // Depan: kertas + ilustrasi
      const paper = faceCache.get(`f${Math.round(w)}`) || buildFacePaper(w, h, radius);
      faceCache.set(`f${Math.round(w)}`, paper);
      ctx.drawImage(paper, ox, oy, w, h);

      // Ilustrasi: memakai bidang lebih lega supaya detail botani terbaca.
      // Versi pertama hanya memakai 64% lebar kartu, sehingga ilustrasi
      // 100×100 terasa kecil dan garis halusnya hilang.
      const padX = w * 0.105;
      const padTop = h * 0.105;
      const padBottom = h * 0.185; // ruang untuk garis label spesimen
      const size = Math.min(w - padX * 2, h - padTop - padBottom);
      const sprite = symbolSprite(card.sym, size);
      ctx.drawImage(sprite, ox + (w - size) / 2, oy + padTop + (h - padTop - padBottom - size) / 2, size, size);

      // Label garis di bawah: penanda spesimen, bukan teks
      const lineY = oy + h * 0.845;
      ctx.strokeStyle = 'rgba(59, 47, 35, 0.30)';
      ctx.lineWidth = Math.max(0.6, w * 0.008);
      ctx.beginPath();
      ctx.moveTo(ox + w * 0.22, lineY);
      ctx.lineTo(ox + w * 0.78, lineY);
      ctx.stroke();

      // Kartu cocok: pin emas + wash hangat
      if (matched) {
        ctx.save();
        roundRect(ctx, ox, oy, w, h, radius);
        ctx.clip();
        const wash = ctx.createLinearGradient(ox, oy, ox, oy + h);
        wash.addColorStop(0, 'rgba(255, 198, 92, 0.20)');
        wash.addColorStop(1, 'rgba(255, 198, 92, 0.05)');
        ctx.fillStyle = wash;
        ctx.fillRect(ox, oy, w, h);
        ctx.restore();

        // Pin
        const pr = Math.max(1.4, w * 0.038);
        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.arc(0, oy + h * 0.10, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120, 88, 24, 0.65)';
        ctx.lineWidth = Math.max(0.5, w * 0.007);
        ctx.stroke();

        // Bingkai emas tipis
        roundRect(ctx, ox + 0.5, oy + 0.5, w - 1, h - 1, radius);
        ctx.strokeStyle = 'rgba(255, 198, 92, 0.60)';
        ctx.lineWidth = Math.max(0.9, w * 0.013);
        ctx.stroke();
      }
    } else {
      // Belakang: kertas gelap + motif
      const back = backCache.get(`b${Math.round(w)}`) || buildBackPaper(w, h, radius);
      backCache.set(`b${Math.round(w)}`, back);
      ctx.drawImage(back, ox, oy, w, h);

      // JEJAK INGATAN: bayangan simbol yang memudar di punggung kartu.
      // Ini mekanik tanda tangan, jadi harus terbaca jelas — bukan efek samar.
      const strength = traceStrength(card, now);
      if (strength > 0.01) {
        const padX = w * 0.115;
        const size = Math.min(w - padX * 2, h - h * 0.23);
        const sprite = symbolSprite(card.traceSym ?? '', size);

        ctx.save();
        roundRect(ctx, ox, oy, w, h, radius);
        ctx.clip();

        // Cincin penanda: membedakan "jejak" dari "kartu terbuka"
        const rr = size * 0.62;
        ctx.globalAlpha = strength * 0.55;
        ctx.strokeStyle = 'rgba(198, 242, 78, 0.85)';
        ctx.lineWidth = Math.max(1.2, w * 0.014);
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();

        // Isi lingkaran: sedikit lebih terang dari punggung, supaya simbol
        // punya latar yang menaikkan kontrasnya.
        ctx.globalAlpha = strength * 0.30;
        ctx.fillStyle = 'rgba(232, 242, 208, 0.9)';
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.fill();

        // Simbol: makin pudar makin buram, seperti ingatan yang melemah
        ctx.globalAlpha = strength * TIMING.traceFull;
        ctx.filter = `blur(${(1 - strength) * Math.max(0.5, w * 0.010)}px)`;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      }

      // Kilau tipis saat kartu berputar
      if (flipActive) {
        const shine = clamp(Math.sin(fp * Math.PI), 0, 1);
        ctx.save();
        roundRect(ctx, ox, oy, w, h, radius);
        ctx.clip();
        const sg = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
        sg.addColorStop(0, `rgba(255, 255, 255, ${0.10 * shine})`);
        sg.addColorStop(0.5, `rgba(255, 255, 255, 0)`);
        ctx.fillStyle = sg;
        ctx.fillRect(ox, oy, w, h);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /* ---------------- Gambar utama ---------------- */

  /**
   * Gambar seluruh papan.
   *
   * Catatan jam: semua stempel waktu pada kartu (`flipAt`, `dealAt`, `traceAt`,
   * `matchAt`) memakai `state.time` milik mesin, BUKAN `performance.now()`.
   * Mencampur keduanya membuat animasi balik dan jejak ingatan salah hitung,
   * dan ikut membeku saat jeda — yang justru diinginkan.
   */
  function draw(state: MemoryState, cursor = -1): void {
    if (!table) buildTable();
    if (!table) return;

    // Jam dari mesin, bukan performance.now(): animasi ikut membeku saat jeda.
    const now = state.time;

    ctx.save();
    ctx.drawImage(table, 0, 0, fieldW, fieldH);

    // Kartu yang belum cocok digambar dulu, yang cocok di atasnya.
    for (const card of state.cards) {
      if (!card.matched) drawCard(card, now);
    }
    for (const card of state.cards) {
      if (card.matched) drawCard(card, now);
    }

    drawParticles();
    if ((state.phase==='playing'||state.phase==='locked') && state.cards[cursor]) {
      const {x,y}=cardPos(cursor);
      roundRect(ctx,x+2,y+2,cardW-4,cardH-4,7);
      ctx.lineWidth=6;
      ctx.strokeStyle='#142111';
      ctx.stroke();
      ctx.lineWidth=3;
      ctx.strokeStyle='#dbff72';
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    layout,
    draw,
    cardPos,
    burstAt,
    updateParticles,
    cardCenter,
    hitTest,
    get size() { return { w: fieldW, h: fieldH }; },
    get cardSize() { return { w: cardW, h: cardH }; },
    get boardSize() { return { w: boardW, h: boardH }; },
    get reduced() { return reduced; },
    get particleCount() { return particles.length; },
    clearParticles() { particles = []; },
    destroy() {
      mq?.removeEventListener('change', onMotionChange);
    },
  };
}
