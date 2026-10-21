/**
 * Renderer Breakout GameIn — kanvas 2D, tanpa aset eksternal.
 *
 * Arah visual: arena batu gelap berlumut, aksen lime GameIn. Menyambung dengan
 * Snake (rumput) supaya terasa satu keluarga, tapi materialnya berbeda.
 *
 * Yang di-cache: latar (bakar sekali per layout) dan sprite brick (satu per
 * tingkat HP per ukuran). Dengan ~60 brick di layar, menggambar gradien per
 * brick tiap frame akan membuang anggaran 16 ms.
 */

import { BOOST, BRICK, COLORS, FIELD_MAX_ASPECT, FIELD_MIN_SIDE } from './rules';
import type { Ball, Drop, GameState } from './game';

/** Hash deterministik: tekstur tidak boleh "bergetar" antar frame. */
function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

interface BrickTier {
  top: string;
  mid: string;
  bot: string;
  seam: string;
}

/**
 * Nada batu per tingkat kekerasan.
 *
 * Percobaan pertama memakai badan hampir hitam + garis tepi lime terang; hasilnya
 * terbaca seperti wireframe, bukan batu. Sekarang badannya diberi warna batu
 * sesungguhnya (lumut / amber / karat), jadi kekerasan terbaca dari materialnya
 * — pelajaran Breakwall "warna = kekerasan", tanpa perlu garis tepi menyala.
 *
 * Tiap tingkat punya 3 varian tipis: cukup untuk menghilangkan kesan
 * copy-paste, tidak sampai mengaburkan arti warna.
 */
const BRICK_TIERS: Record<1 | 2 | 3, BrickTier[]> = {
  1: [
    { top: '#7C9455', mid: '#5C7040', bot: '#37452A', seam: '#A8D93A' },
    { top: '#74904F', mid: '#556B3B', bot: '#334026', seam: '#A8D93A' },
    { top: '#84A05C', mid: '#627846', bot: '#3B4A2D', seam: '#A8D93A' },
  ],
  2: [
    { top: '#96793F', mid: '#705B2F', bot: '#46381D', seam: '#FFC65C' },
    { top: '#8D713A', mid: '#68542B', bot: '#41341B', seam: '#FFC65C' },
    { top: '#A08246', mid: '#796333', bot: '#4B3C20', seam: '#FFC65C' },
  ],
  3: [
    { top: '#96543F', mid: '#6F3D2E', bot: '#45261C', seam: '#FF8A6A' },
    { top: '#8D4E3A', mid: '#683929', bot: '#401F17', seam: '#FF8A6A' },
    { top: '#A05C46', mid: '#784334', bot: '#4B2A1F', seam: '#FF8A6A' },
  ],
};

function tierFor(hp: number, variant: number): BrickTier {
  const bucket = hp >= 3 ? 3 : hp === 2 ? 2 : 1;
  const list = BRICK_TIERS[bucket];
  return list[variant % list.length];
}

/**
 * Retak batu.
 *
 * Percobaan pertama memakai perubahan sudut kecil per segmen sehingga hasilnya
 * busur halus — terbaca seperti "senyum", bukan retak. Sekarang: retak memancar
 * dari satu titik, segmen pendek, dan tiap segmen berbelok tajam.
 */
function drawFracture(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  hp: number,
  seed: number,
): void {
  const branches = 1 + hp;

  for (let i = 0; i < branches; i += 1) {
    // Titik asal di dekat tepi, supaya retak terlihat masuk dari luar balok.
    const side = Math.floor(hash2(i, seed, 83) * 4);
    let x = side === 0 ? 0 : side === 1 ? w : hash2(i, seed, 85) * w;
    let y = side === 2 ? 0 : side === 3 ? h : hash2(i, seed, 87) * h;

    let ang = Math.atan2(h * 0.5 - y, w * 0.5 - x) + (hash2(i, seed, 97) - 0.5) * 1.3;

    const segs = 3 + Math.floor(hash2(i, seed, 101) * 3);
    g.beginPath();
    g.moveTo(x, y);

    for (let s = 0; s < segs; s += 1) {
      // Belokan tajam: 0,5–1,6 rad, bukan 0,1 rad.
      ang += (hash2(i * 11 + s, seed, 103) - 0.5) * 2.0;
      const len = (0.09 + hash2(i * 11 + s, seed, 107) * 0.17) * Math.min(w, h);
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      g.lineTo(x, y);
    }

    g.lineJoin = 'miter';
    g.lineCap = 'butt';
    g.strokeStyle = 'rgba(0, 0, 0, 0.50)';
    g.lineWidth = Math.max(0.6, h * 0.038);
    g.stroke();
  }
}

/** Sudut terkikis: beberapa brick kehilangan pojok, jadi tidak terasa dicetak. */
function chipCorner(g: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const corner = Math.floor(hash2(seed, 3, 151) * 4);
  const size = (0.16 + hash2(seed, 5, 151) * 0.16) * Math.min(w, h);
  const cx = corner % 2 === 0 ? 0 : w;
  const cy = corner < 2 ? 0 : h;
  const dx = corner % 2 === 0 ? 1 : -1;
  const dy = corner < 2 ? 1 : -1;

  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + dx * size * (0.7 + hash2(seed, 7, 151) * 0.6), cy);
  g.lineTo(cx, cy + dy * size);
  g.closePath();
  g.fillStyle = 'rgba(12, 16, 10, 0.55)';
  g.fill();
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

export interface BreakoutRenderer {
  /** Tentukan ukuran lapangan dari ruang yang tersedia. */
  layout(availW: number, availH: number): { width: number; height: number };
  draw(state: GameState, now: number): void;
  burstAt(x: number, y: number, color: string, count?: number, spread?: number): void;
  updateParticles(dt: number): void;
  clearParticles(): void;
  destroy(): void;
  readonly size: { w: number; h: number };
  readonly reduced: boolean;
  readonly particleCount: number;
}

export function createRenderer(canvas: HTMLCanvasElement): BreakoutRenderer {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Canvas 2D tidak tersedia');
  // Anotasi eksplisit: TypeScript tidak membawa penyempitan `!context` ke dalam
  // closure, jadi tanpa ini semua pemakaian di fungsi dalam dianggap null.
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

  let backdrop: HTMLCanvasElement | null = null;
  const brickCache = new Map<string, HTMLCanvasElement>();
  let particles: Particle[] = [];

  /* ---------------- Layout ---------------- */

  /**
   * Tentukan ukuran lapangan dari ruang yang tersedia.
   *
   * Portrait dibiarkan sangat jangkung (tanpa batas bawah) karena Breakout
   * justru lebih enak dengan jarak tempuh bola yang panjang, dan arena yang
   * tidak memakai seluruh tinggi layar menyisakan ruang kosong yang terlihat
   * seperti bug. Batas atas tetap ada supaya tidak jadi pita tipis.
   */
  function layout(availW: number, availH: number): { width: number; height: number } {
    let w = Math.max(FIELD_MIN_SIDE, availW);
    let h = Math.max(FIELD_MIN_SIDE, availH);

    const aspect = w / h;
    const maxA = FIELD_MAX_ASPECT;
    if (aspect > maxA) w = h * maxA;

    fieldW = Math.floor(w);
    fieldH = Math.floor(h);

    dpr = Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    canvas.width = Math.round(fieldW * dpr);
    canvas.height = Math.round(fieldH * dpr);
    canvas.style.width = `${fieldW}px`;
    canvas.style.height = `${fieldH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    backdrop = null;
    brickCache.clear();

    return { width: fieldW, height: fieldH };
  }

  /* ---------------- Latar ---------------- */

  /** Batu + lumut, dibakar sekali per layout. */
  function buildBackdrop(): void {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(fieldW * dpr));
    c.height = Math.max(1, Math.round(fieldH * dpr));
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dasar batu
    const base = g.createLinearGradient(0, 0, 0, fieldH);
    base.addColorStop(0, COLORS.stoneMid);
    base.addColorStop(0.5, COLORS.stoneBase);
    base.addColorStop(1, COLORS.stoneDeep);
    g.fillStyle = base;
    g.fillRect(0, 0, fieldW, fieldH);

    // Lapisan sedimen: garis horizontal tipis, memberi skala & arah.
    // Dibuat sangat rendah kontras — versi pertama terlalu jelas dan terbaca
    // seperti garis tabel, bukan lapisan batu.
    const strata = 10;
    for (let i = 0; i < strata; i += 1) {
      const y = (i / strata) * fieldH + hash2(i, 1, 7) * (fieldH / strata) * 0.6;
      const alpha = 0.015 + hash2(i, 2, 7) * 0.025;
      g.strokeStyle =
        hash2(i, 3, 7) > 0.5 ? `rgba(200, 216, 176, ${alpha})` : `rgba(0, 0, 0, ${alpha + 0.02})`;
      g.lineWidth = 1 + hash2(i, 4, 7) * 2.2;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= fieldW; x += fieldW / 8) {
        g.lineTo(x, y + (hash2(i, x, 7) - 0.5) * 9);
      }
      g.stroke();
    }

    // Butir batu halus
    const grains = Math.round((fieldW * fieldH) / 620);
    for (let i = 0; i < grains; i += 1) {
      const gx = hash2(i, 5, 23) * fieldW;
      const gy = hash2(i, 6, 23) * fieldH;
      const s = 0.6 + hash2(i, 7, 23) * 1.6;
      const light = hash2(i, 8, 23) > 0.44;
      g.fillStyle = light ? 'rgba(176, 196, 148, 0.13)' : 'rgba(0, 0, 0, 0.20)';
      g.fillRect(gx, gy, s, s);
    }

    // Retak panjang: memberi kesan lempeng batu besar
    const cracks = 9;
    g.lineCap = 'round';
    for (let i = 0; i < cracks; i += 1) {
      let cx = hash2(i, 9, 31) * fieldW;
      let cy = hash2(i, 10, 31) * fieldH;
      let ang = hash2(i, 11, 31) * Math.PI * 2;
      const segs = 3 + Math.floor(hash2(i, 12, 31) * 4);
      g.strokeStyle = 'rgba(0, 0, 0, 0.30)';
      g.lineWidth = 0.9 + hash2(i, 13, 31) * 1.3;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let s = 0; s < segs; s += 1) {
        ang += (hash2(i, 14 + s, 31) - 0.5) * 1.4;
        const len = (0.03 + hash2(i, 20 + s, 31) * 0.07) * Math.min(fieldW, fieldH);
        cx += Math.cos(ang) * len;
        cy += Math.sin(ang) * len;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }

    // Lumut: hanya di bagian bawah & tepi, tipis, supaya tidak jadi gumpalan
    const mossSpots = 14;
    for (let i = 0; i < mossSpots; i += 1) {
      const mx = hash2(i, 30, 41) * fieldW;
      const my = fieldH * (0.55 + hash2(i, 31, 41) * 0.45);
      const mr = (0.05 + hash2(i, 32, 41) * 0.11) * Math.min(fieldW, fieldH);
      const rg = g.createRadialGradient(mx, my, 0, mx, my, mr);
      rg.addColorStop(0, 'rgba(74, 112, 58, 0.20)');
      rg.addColorStop(0.55, 'rgba(52, 82, 44, 0.10)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(mx, my, mr, 0, Math.PI * 2);
      g.fill();
    }

    // Cahaya dari atas: arena terasa punya satu sumber cahaya
    const key = g.createRadialGradient(
      fieldW * 0.5,
      -fieldH * 0.12,
      0,
      fieldW * 0.5,
      -fieldH * 0.12,
      fieldH * 1.05,
    );
    key.addColorStop(0, 'rgba(214, 232, 184, 0.13)');
    key.addColorStop(0.55, 'rgba(214, 232, 184, 0.03)');
    key.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = key;
    g.fillRect(0, 0, fieldW, fieldH);

    // Vignette
    const vg = g.createRadialGradient(
      fieldW / 2,
      fieldH * 0.44,
      Math.min(fieldW, fieldH) * 0.26,
      fieldW / 2,
      fieldH * 0.5,
      Math.max(fieldW, fieldH) * 0.8,
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.40)');
    g.fillStyle = vg;
    g.fillRect(0, 0, fieldW, fieldH);

    // Ambang bawah: garis batu tipis di bawah paddle, memberi arena "lantai".
    // Tanpa ini, ruang kosong bawah terbaca seperti area yang lupa digambar.
    const floorY = fieldH * 0.955;
    const floorGrad = g.createLinearGradient(0, floorY - fieldH * 0.05, 0, fieldH);
    floorGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
    g.fillStyle = floorGrad;
    g.fillRect(0, floorY - fieldH * 0.05, fieldW, fieldH);

    g.strokeStyle = 'rgba(198, 242, 78, 0.10)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, floorY);
    g.lineTo(fieldW, floorY);
    g.stroke();

    // Bingkai dalam
    g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, fieldW - 2, fieldH - 2);

    backdrop = c;
  }

  /* ---------------- Sprite brick ---------------- */

  /**
   * Brick digambar sekali per (hp, ukuran) lalu di-blit.
   * Teksturnya sengaja identik per tingkat HP supaya kekerasan terbaca dari
   * warna seam + jumlah retak (pelajaran Breakwall: warna = kekerasan).
   */
  function brickSprite(hp: number, w: number, h: number, radius: number, variant: number): HTMLCanvasElement {
    const key = `${hp}|${Math.round(w)}|${Math.round(h)}|${variant}`;
    const cached = brickCache.get(key);
    if (cached) return cached;

    const tier = tierFor(hp, variant);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    const g = c.getContext('2d');
    if (!g) return c;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bevel = Math.max(2, h * BRICK.bevelRatio);

    // Badan batu: warna material sesuai kekerasan
    const body = g.createLinearGradient(0, 0, 0, h);
    body.addColorStop(0, tier.top);
    body.addColorStop(0.46, tier.mid);
    body.addColorStop(1, tier.bot);
    roundRect(g, 0, 0, w, h, radius);
    g.fillStyle = body;
    g.fill();

    g.save();
    roundRect(g, 0, 0, w, h, radius);
    g.clip();

    // Butir permukaan
    const grains = Math.max(10, Math.round((w * h) / 24));
    for (let i = 0; i < grains; i += 1) {
      const gx = hash2(i, hp + variant * 31, 61) * w;
      const gy = hash2(i, hp + variant * 31 + 7, 61) * h;
      const s = 0.5 + hash2(i, hp + variant * 31 + 13, 61) * 1.4;
      const light = hash2(i, hp + variant * 31 + 19, 61) > 0.44;
      g.fillStyle = light ? 'rgba(212, 228, 180, 0.15)' : 'rgba(0, 0, 0, 0.24)';
      g.fillRect(gx, gy, s, s);
    }

    // Bevel atas: inilah yang membuatnya terbaca sebagai balok, bukan bidang
    const top = g.createLinearGradient(0, 0, 0, bevel);
    top.addColorStop(0, 'rgba(232, 244, 206, 0.50)');
    top.addColorStop(0.5, 'rgba(232, 244, 206, 0.14)');
    top.addColorStop(1, 'rgba(232, 244, 206, 0)');
    g.fillStyle = top;
    g.fillRect(0, 0, w, bevel);

    // Bevel bawah: bayangan
    const bot = g.createLinearGradient(0, h - bevel, 0, h);
    bot.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bot.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
    g.fillStyle = bot;
    g.fillRect(0, h - bevel, w, bevel);

    // Retak tidak beraturan
    drawFracture(g, w, h, hp, hp * 17 + variant * 43 + 3);

    // Sudut terkikis pada sebagian brick
    if (hash2(variant, hp, 149) > 0.45) {
      chipCorner(g, w, h, variant * 13 + hp);
    }

    // Sedikit lumut di sudut bawah: mengikat ke tema, tidak mengganggu keterbacaan
    const mossCount = hp >= 3 ? 3 : 2;
    for (let i = 0; i < mossCount; i += 1) {
      const mx = hash2(i, hp + variant, 131) * w;
      const my = h * (0.62 + hash2(i, hp + variant, 137) * 0.34);
      const mr = Math.max(2, h * (0.16 + hash2(i, hp + variant, 139) * 0.16));
      const mg = g.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, 'rgba(104, 152, 74, 0.46)');
      mg.addColorStop(1, 'rgba(104, 152, 74, 0)');
      g.fillStyle = mg;
      g.beginPath();
      g.arc(mx, my, mr, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();

    // Tepi: garis gelap luar + garis terang dalam → balok punya ketebalan nyata
    roundRect(g, 0.5, 0.5, w - 1, h - 1, radius);
    g.strokeStyle = 'rgba(0, 0, 0, 0.62)';
    g.lineWidth = 1;
    g.stroke();

    roundRect(g, 1.5, 1.5, w - 3, h - 3, Math.max(1, radius - 1));
    g.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    g.lineWidth = 1;
    g.stroke();

    brickCache.set(key, c);
    return c;
  }

  /* ---------------- Partikel ---------------- */

  function burstAt(x: number, y: number, color: string, count = 8, spread = 1): void {
    const total = reduced ? Math.min(count, 3) : count;
    for (let i = 0; i < total; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = (40 + Math.random() * 170) * spread;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: 0,
        max: 0.34 + Math.random() * 0.34,
        size: 1.2 + Math.random() * 2.6,
        color,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        grav: 260,
      });
    }
  }

  function updateParticles(dt: number): void {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  function drawParticles(): void {
    for (const p of particles) {
      const t = p.life / p.max;
      const alpha = 1 - t * t;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      const s = p.size * (1 - t * 0.45);
      ctx.fillRect(-s / 2, -s / 2, s, s * 0.78);
      ctx.restore();
    }
  }

  /* ---------------- Gambar utama ---------------- */

  function drawBricks(state: GameState): void {
    const radius = Math.max(2, Math.min(state.bricks[0]?.h || 12, 34) * 0.16);

    for (const b of state.bricks) {
      if (!b.alive) continue;

      // Varian dipilih dari posisi, jadi brick bersebelahan tidak identik.
      const variant = Math.floor(hash2(b.col, b.row, 173) * 3);
      const sprite = brickSprite(b.hp, b.w, b.h, radius, variant);
      ctx.drawImage(sprite, b.x, b.y, b.w, b.h);

      // Kilatan saat baru kena.
      //
      // Versi lab menyimpan `hitAt` dalam DETIK (`state.time`) lalu
      // membandingkannya dengan `performance.now()` dalam MILIDETIK, sehingga
      // selisihnya selalu ribuan dan kilatan tidak pernah tampil. Sekarang
      // keduanya memakai skala waktu yang sama (detik).
      const age = state.time - b.hitAt;
      if (age >= 0 && age < 0.17 && !reduced) {
        const k = 1 - age / 0.17;
        ctx.save();
        ctx.globalAlpha = k * 0.55;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, b.x, b.y, b.w, b.h, radius);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawDrops(state: GameState, now: number): void {
    for (const d of state.drops) {
      const def = BOOST[d.type];
      if (!def) continue;
      const color = def.harmful ? COLORS.warn : COLORS.lime;
      const pulse = reduced ? 1 : 1 + Math.sin(now / 170 + d.x) * 0.07;
      const r = d.r * pulse;

      // Cahaya luar
      const glow = ctx.createRadialGradient(d.x, d.y, r * 0.3, d.x, d.y, r * 2.4);
      glow.addColorStop(0, `${color}55`);
      glow.addColorStop(1, `${color}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Kapsul
      const body = ctx.createLinearGradient(d.x, d.y - r, d.x, d.y + r);
      body.addColorStop(0, def.harmful ? '#FFC48A' : '#E4FF9A');
      body.addColorStop(1, def.harmful ? '#C46A20' : '#7FB62C');
      ctx.fillStyle = body;
      roundRect(ctx, d.x - r, d.y - r, r * 2, r * 2, r * 0.44);
      ctx.fill();

      ctx.strokeStyle = 'rgba(12, 18, 10, 0.55)';
      ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.stroke();

      drawDropGlyph(d, def.glyph, r);
    }
  }

  function drawDropGlyph(d: Drop, glyph: string, r: number): void {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.strokeStyle = '#101A0C';
    ctx.fillStyle = '#101A0C';
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.lineCap = 'round';
    const u = r * 0.42;

    if (glyph === 'wide') {
      ctx.beginPath();
      ctx.moveTo(-u, 0);
      ctx.lineTo(u, 0);
      ctx.moveTo(-u, 0);
      ctx.lineTo(-u * 0.45, -u * 0.5);
      ctx.moveTo(-u, 0);
      ctx.lineTo(-u * 0.45, u * 0.5);
      ctx.moveTo(u, 0);
      ctx.lineTo(u * 0.45, -u * 0.5);
      ctx.moveTo(u, 0);
      ctx.lineTo(u * 0.45, u * 0.5);
      ctx.stroke();
    } else if (glyph === 'narrow') {
      ctx.beginPath();
      ctx.moveTo(-u, 0);
      ctx.lineTo(u, 0);
      ctx.moveTo(-u * 0.45, -u * 0.5);
      ctx.lineTo(-u, 0);
      ctx.lineTo(-u * 0.45, u * 0.5);
      ctx.moveTo(u * 0.45, -u * 0.5);
      ctx.lineTo(u, 0);
      ctx.lineTo(u * 0.45, u * 0.5);
      ctx.stroke();
    } else if (glyph === 'multi') {
      for (const ox of [-u * 0.85, 0, u * 0.85]) {
        ctx.beginPath();
        ctx.arc(ox, 0, r * 0.17, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, u * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -u * 0.55);
      ctx.moveTo(0, 0);
      ctx.lineTo(u * 0.42, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPaddle(state: GameState, now: number): void {
    const p = state.paddle;
    const left = p.cx - p.w / 2;
    // Radius kecil: paddle adalah balok batu, bukan kapsul.
    const radius = Math.max(2, p.h * 0.22);
    const ready = state.chargeReady;

    // Cahaya saat charge penuh. Meter charge TIDAK digambar di dalam paddle:
    // indikatornya satu bar di rail atas papan, supaya tidak ada dua penanda
    // untuk besaran yang sama.
    if (ready && !reduced) {
      const pulse = 0.55 + Math.sin(now / 150) * 0.45;
      const glow = ctx.createRadialGradient(
        p.cx,
        p.y + p.h / 2,
        0,
        p.cx,
        p.y + p.h / 2,
        p.w * 0.85,
      );
      glow.addColorStop(0, `rgba(198, 242, 78, ${0.3 * pulse})`);
      glow.addColorStop(1, 'rgba(198, 242, 78, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(p.cx, p.y + p.h / 2, p.w * 0.85, p.h * 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bayangan
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#000000';
    roundRect(ctx, left, p.y + p.h * 0.55, p.w, p.h, radius);
    ctx.fill();
    ctx.restore();

    // Badan batu
    const body = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    body.addColorStop(0, '#5A6748');
    body.addColorStop(0.32, '#3D4832');
    body.addColorStop(1, '#1E2619');
    roundRect(ctx, left, p.y, p.w, p.h, radius);
    ctx.fillStyle = body;
    ctx.fill();

    ctx.save();
    roundRect(ctx, left, p.y, p.w, p.h, radius);
    ctx.clip();

    // Butir batu pada paddle
    const grains = Math.max(10, Math.round(p.w * 0.42));
    for (let i = 0; i < grains; i += 1) {
      const gx = left + hash2(i, 3, 211) * p.w;
      const gy = p.y + hash2(i, 5, 211) * p.h;
      const s = 0.6 + hash2(i, 7, 211) * 1.3;
      const light = hash2(i, 9, 211) > 0.46;
      ctx.fillStyle = light ? 'rgba(214, 230, 184, 0.16)' : 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(gx, gy, s, s);
    }

    // Bevel atas terang: paddle terbaca sebagai balok batu, bukan kapsul datar
    const bevelH = Math.max(2, p.h * 0.34);
    const bevel = ctx.createLinearGradient(0, p.y, 0, p.y + bevelH);
    bevel.addColorStop(0, 'rgba(236, 246, 210, 0.46)');
    bevel.addColorStop(1, 'rgba(236, 246, 210, 0)');
    ctx.fillStyle = bevel;
    ctx.fillRect(left, p.y, p.w, bevelH);

    // Lumut di sisi atas paddle
    const moss = ctx.createLinearGradient(0, p.y, 0, p.y + p.h * 0.7);
    moss.addColorStop(0, 'rgba(88, 138, 64, 0.42)');
    moss.addColorStop(1, 'rgba(88, 138, 64, 0)');
    ctx.fillStyle = moss;
    ctx.fillRect(left, p.y, p.w, p.h * 0.7);

    ctx.restore();

    // Garis tepi
    roundRect(ctx, left + 0.5, p.y + 0.5, p.w - 1, p.h - 1, radius);
    ctx.strokeStyle = ready ? COLORS.lime : 'rgba(198, 242, 78, 0.42)';
    ctx.lineWidth = ready ? 2 : 1.2;
    ctx.stroke();
  }

  function drawBall(b: Ball): void {
    // Ekor komet: dihitung dari vektor kecepatan, bukan riwayat posisi.
    // Falloff kuadratik + panjang pendek supaya terbaca sebagai ekor cahaya,
    // bukan panah. Versi pertama memakai falloff linear dan terlalu panjang.
    if (!reduced) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1) {
        const ux = b.vx / speed;
        const uy = b.vy / speed;
        const len = b.r * 3.6;
        const steps = 9;
        for (let i = steps; i >= 1; i -= 1) {
          const t = i / steps;
          const fall = (1 - t) * (1 - t);
          const gx = b.x - ux * len * t;
          const gy = b.y - uy * len * t;
          ctx.globalAlpha = fall * 0.26;
          ctx.fillStyle = b.pierce ? '#FFFFFF' : COLORS.lime;
          ctx.beginPath();
          ctx.arc(gx, gy, b.r * (1 - t * 0.55), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    const core = b.pierce ? '#FFFFFF' : '#F4FFC8';

    // Cahaya luar
    const glowRadius = b.r * (b.pierce ? 5.2 : 3.4);
    const glow = ctx.createRadialGradient(b.x, b.y, b.r * 0.4, b.x, b.y, glowRadius);
    glow.addColorStop(0, b.pierce ? 'rgba(255,255,255,0.55)' : 'rgba(240,255,200,0.50)');
    glow.addColorStop(1, 'rgba(198,242,78,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inti: putih-hijau sangat terang supaya tidak tenggelam di depan brick
    const ball = ctx.createRadialGradient(
      b.x - b.r * 0.3,
      b.y - b.r * 0.35,
      b.r * 0.1,
      b.x,
      b.y,
      b.r,
    );
    ball.addColorStop(0, core);
    ball.addColorStop(0.55, b.pierce ? '#E8FFB0' : '#DFFF7A');
    ball.addColorStop(1, b.pierce ? '#B8E85A' : '#B6E840');
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Cincin gelap tipis: memisahkan bola dari brick seterang apa pun
    ctx.strokeStyle = 'rgba(12, 20, 8, 0.55)';
    ctx.lineWidth = Math.max(1, b.r * 0.22);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + ctx.lineWidth * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Titik pantul
    if (!reduced) {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.34, b.r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function draw(state: GameState, now: number): void {
    if (!backdrop) buildBackdrop();

    ctx.save();

    // Guncangan layar
    if (!reduced && state.shake > 0.001) {
      const s = state.shake * 4.5;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    if (backdrop) ctx.drawImage(backdrop, 0, 0, fieldW, fieldH);

    drawBricks(state);
    drawDrops(state, now);
    drawPaddle(state, now);
    for (const b of state.balls) drawBall(b);
    drawParticles();

    // Kilatan saat Break aktif
    if (state.flash > 0.001) {
      ctx.globalAlpha = state.flash * 0.32;
      ctx.fillStyle = COLORS.lime;
      ctx.fillRect(0, 0, fieldW, fieldH);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  return {
    layout,
    draw,
    burstAt,
    updateParticles,
    get size() {
      return { w: fieldW, h: fieldH };
    },
    get reduced() {
      return reduced;
    },
    get particleCount() {
      return particles.length;
    },
    clearParticles() {
      particles = [];
    },
    destroy() {
      mq?.removeEventListener('change', onMotionChange);
    },
  };
}
