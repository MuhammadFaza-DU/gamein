/**
 * 24 ilustrasi botani, digambar sepenuhnya lewat path canvas.
 *
 * Nol file gambar → nol masalah lisensi, nol request, dan bisa digambar pada
 * ukuran berapa pun dengan ketajaman penuh (termasuk DPR 2).
 *
 * Gaya: ilustrasi herbarium — dua lapis, persis cara ilustrator botani bekerja:
 *   1. WASH  : bidang warna basah, sedikit meluber keluar garis.
 *   2. INK   : garis tinta cokelat di atasnya.
 * Ditambah goresan urat dan titik butir supaya terasa digambar tangan,
 * bukan di-generate.
 *
 * Semua digambar dalam ruang 100×100, lalu diskalakan oleh pemanggil.
 */

import { COLORS, WASH } from './rules';

const INK = COLORS.inkBrown;
const INK_FAINT = 'rgba(59, 47, 35, 0.42)';

/* ---------------- Primitif ---------------- */

/** Daun lonjong: dua busur kuadratik dari pangkal ke ujung. */
function leafShape(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  ang: number,
  bow = 0,
) {
  const tx = x + Math.cos(ang) * len;
  const ty = y + Math.sin(ang) * len;
  const nx = -Math.sin(ang) * wid;
  const ny = Math.cos(ang) * wid;
  const mx = (x + tx) / 2;
  const my = (y + ty) / 2;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(mx + nx + bow, my + ny + bow, tx, ty);
  g.quadraticCurveTo(mx - nx + bow, my - ny + bow, x, y);
  g.closePath();
}

/** Urat: satu tulang daun + urat samping menyirip. */
function veins(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  ang: number,
  count = 5,
  spread = 0.62,
  shrink = 0.24,
) {
  const tx = x + Math.cos(ang) * len;
  const ty = y + Math.sin(ang) * len;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(tx, ty);
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const px = x + Math.cos(ang) * len * t;
    const py = y + Math.sin(ang) * len * t;
    const l = len * shrink * (1 - Math.abs(t - 0.5) * 1.1);
    if (l <= 0) continue;
    for (const side of [-1, 1]) {
      const a = ang + side * spread;
      g.moveTo(px, py);
      g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    }
  }
  g.stroke();
}

/** Lingkaran wash. */
function disc(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.closePath();
}

/** Kelopak membulat dari pusat. */
function petal(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ang: number,
  dist: number,
  len: number,
  wid: number,
) {
  const bx = cx + Math.cos(ang) * dist;
  const by = cy + Math.sin(ang) * dist;
  const tx = cx + Math.cos(ang) * (dist + len);
  const ty = cy + Math.sin(ang) * (dist + len);
  const nx = -Math.sin(ang) * wid;
  const ny = Math.cos(ang) * wid;
  g.beginPath();
  g.moveTo(bx, by);
  g.bezierCurveTo(
    bx + nx * 1.35, by + ny * 1.35,
    tx + nx * 1.05, ty + ny * 1.05,
    tx, ty,
  );
  g.bezierCurveTo(
    tx - nx * 1.05, ty - ny * 1.05,
    bx - nx * 1.35, by - ny * 1.35,
    bx, by,
  );
  g.closePath();
}

/** Kelopak meruncing (untuk teratai / matahari). */

/** Batang melengkung. */
function stem(
  g: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bend = 0,
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const nx = -(y2 - y1);
  const ny = x2 - x1;
  const l = Math.hypot(nx, ny) || 1;
  g.beginPath();
  g.moveTo(x1, y1);
  g.quadraticCurveTo(mx + (nx / l) * bend, my + (ny / l) * bend, x2, y2);
}

/* ---------------- 24 Simbol ---------------- */

/**
 * Penggambar per simbol. Tipe objek dianotasi supaya 24 fungsi di bawahnya
 * mendapat tipe parameter dari konteks, tanpa perlu anotasi satu per satu.
 */
const P: Record<string, (g: CanvasRenderingContext2D, w: number) => void> = {};

/** 1. Daun — satu daun lebar diagonal dengan urat menyirip. */
P.daun = (g, w) => {
  const x = 26;
  const y = 78;
  const ang = -Math.PI / 3.2;
  const len = 62;
  const wid = 19;

  g.fillStyle = WASH.sage;
  leafShape(g, x, y, len, wid, ang, 4);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Urat utama + menyirip
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.95;
  veins(g, x, y, len, ang, 7, 0.72, 0.28);

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  stem(g, 22, 94, x + 1, y + 1, 5);
  g.stroke();
};

/** 2. Pakis — tulang melengkung dengan pinnae, ujung menggulung. */
P.pakis = (g, w) => {
  const baseX = 30;
  const baseY = 90;
  const tipX = 62;
  const tipY = 16;

  // Tulang daun
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = baseX + (tipX - baseX) * t + Math.sin(t * 2.6) * 6;
    const y = baseY + (tipY - baseY) * t;
    pts.push({ x, y });
  }

  // Pinnae
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[i - 1];
    const ang = Math.atan2(p.y - prev.y, p.x - prev.x);
    const len = 22 * (1 - i / (pts.length + 1.4));
    if (len < 3) continue;
    for (const side of [-1, 1]) {
      const a = ang + side * 1.12;
      g.fillStyle = WASH.moss;
      leafShape(g, p.x, p.y, len, len * 0.30, a, 1.5);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = w * 0.85;
      g.stroke();
    }
  }

  // Tulang utama
  g.strokeStyle = INK;
  g.lineWidth = w * 1.7;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) g.lineTo(p.x, p.y);
  g.stroke();

  // Ujung menggulung (fiddlehead)
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.beginPath();
  g.arc(tipX + 1, tipY + 5, 7, Math.PI * 0.9, Math.PI * 2.5);
  g.stroke();
};

/** 3. Semanggi — tiga daun jantung dari satu titik. */
P.semanggi = (g, w) => {
  const cx = 50;
  const cy = 42;

  for (const a of [-Math.PI / 2, -Math.PI / 2 + 2.094, -Math.PI / 2 - 2.094]) {
    const px = cx + Math.cos(a) * 4;
    const py = cy + Math.sin(a) * 4;
    g.fillStyle = WASH.sageDeep;
    // Daun semanggi: dua cuping di ujung
    const tipX = cx + Math.cos(a) * 30;
    const tipY = cy + Math.sin(a) * 30;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    g.beginPath();
    g.moveTo(px, py);
    g.quadraticCurveTo(tipX + nx * 13, tipY + ny * 13, tipX + nx * 8, tipY + ny * 8);
    g.quadraticCurveTo(tipX, tipY + 3, tipX - nx * 8, tipY - ny * 8);
    g.quadraticCurveTo(tipX - nx * 13, tipY - ny * 13, px, py);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.3;
    g.stroke();

    g.strokeStyle = INK_FAINT;
    g.lineWidth = w * 0.7;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(tipX, tipY);
    g.stroke();
  }

  g.strokeStyle = INK;
  g.lineWidth = w * 1.8;
  stem(g, cx, cy, cx + 2, 90, 8);
  g.stroke();
};

/** 4. Bunga lima — lima kelopak membulat. */
P.bunga5 = (g, w) => {
  const cx = 50;
  const cy = 44;

  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    g.fillStyle = WASH.rose;
    petal(g, cx, cy, a, 4, 27, 13);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.25;
    g.stroke();
  }

  g.fillStyle = WASH.ochre;
  disc(g, cx, cy, 8);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.4;
  g.stroke();

  // Benang sari
  g.fillStyle = INK;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    disc(g, cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 1.15);
    g.fill();
  }

  g.strokeStyle = INK;
  g.lineWidth = w * 1.8;
  stem(g, cx, cy + 8, cx - 3, 90, -9);
  g.stroke();
};

/** 5. Matahari — dua baris kelopak membulat (bukan bintang tajam). */
P.matahari = (g, w) => {
  const cx = 50;
  const cy = 44;

  // Baris luar: kelopak membulat agak panjang
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    g.fillStyle = i % 2 ? WASH.ochre : 'rgba(214, 184, 112, 0.50)';
    petal(g, cx, cy, a, 10, 20, 6.2);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.0;
    g.stroke();
  }

  // Baris dalam: kelopak pendek, warna lebih gelap → kedalaman
  const m = 11;
  for (let i = 0; i < m; i++) {
    const a = (i * Math.PI * 2) / m + 0.28;
    g.fillStyle = 'rgba(176, 138, 74, 0.62)';
    petal(g, cx, cy, a, 6, 12, 5);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 0.85;
    g.stroke();
  }

  // Cakram
  g.fillStyle = WASH.bark;
  disc(g, cx, cy, 12.5);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Biji di cakram: dua cincin
  g.fillStyle = INK;
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 6 : 11;
    const rr = ring === 0 ? 4.5 : 8.4;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + ring * 0.4;
      disc(g, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.95);
      g.fill();
    }
  }

  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  stem(g, cx, cy + 12, cx + 4, 92, 7);
  g.stroke();
};

/** 6. Jamur — tudung, bilah, bintik. */
P.jamur = (g, w) => {
  const cx = 50;
  const capY = 44;
  const capW = 34;

  // Tudung
  g.fillStyle = WASH.rust;
  g.beginPath();
  g.moveTo(cx - capW, capY);
  g.bezierCurveTo(cx - capW, capY - 30, cx + capW, capY - 30, cx + capW, capY);
  g.quadraticCurveTo(cx, capY + 7, cx - capW, capY);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.6;
  g.stroke();

  // Batang
  g.fillStyle = WASH.ochre;
  g.beginPath();
  g.moveTo(cx - 7, capY);
  g.quadraticCurveTo(cx - 8, capY + 30, cx - 10, 88);
  g.lineTo(cx + 10, 88);
  g.quadraticCurveTo(cx + 8, capY + 30, cx + 7, capY);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Bilah
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.9;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(cx + i * 8, capY + 1);
    g.lineTo(cx + i * 6, capY + 6);
    g.stroke();
  }

  // Bintik
  g.fillStyle = 'rgba(239, 230, 204, 0.75)';
  for (const [dx, dy, r] of [[-16, -14, 3.2], [6, -20, 2.6], [18, -8, 2.2], [-4, -8, 2.4]]) {
    disc(g, cx + dx, capY + dy, r);
    g.fill();
  }
};

/** 7. Kerang kayu — kipas dengan lengkung konsentris. */
P.kerang = (g, w) => {
  const cx = 50;
  const cy = 78;
  const R = 40;

  g.fillStyle = WASH.bark;
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, R, Math.PI * 1.12, Math.PI * 1.88);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.6;
  g.stroke();

  // Lengkung konsentris
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.9;
  for (const r of [14, 23, 32]) {
    g.beginPath();
    g.arc(cx, cy, r, Math.PI * 1.14, Math.PI * 1.86);
    g.stroke();
  }

  // Garis radial
  for (let i = 0; i <= 7; i++) {
    const a = Math.PI * 1.12 + (i / 7) * Math.PI * 0.76;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    g.stroke();
  }

  // Pangkal
  g.strokeStyle = INK;
  g.lineWidth = w * 2.2;
  g.beginPath();
  g.moveTo(cx - 5, cy + 2);
  g.lineTo(cx + 5, cy + 2);
  g.stroke();
};

/** 8. Biji — buah bersayap dengan tudung bertekstur. */
P.biji = (g, w) => {
  const cx = 50;
  const cy = 56;

  // Sayap kiri & kanan: ciri paling pembeda biji bersayap
  g.fillStyle = 'rgba(201, 169, 97, 0.40)';
  g.beginPath();
  g.moveTo(cx - 4, cy - 4);
  g.bezierCurveTo(cx - 26, cy - 12, cx - 30, cy + 10, cx - 10, cy + 12);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.15;
  g.stroke();

  g.fillStyle = 'rgba(201, 169, 97, 0.40)';
  g.beginPath();
  g.moveTo(cx + 4, cy - 4);
  g.bezierCurveTo(cx + 26, cy - 12, cx + 30, cy + 10, cx + 10, cy + 12);
  g.closePath();
  g.fill();
  g.stroke();

  // Badan biji: bulat telur
  g.fillStyle = WASH.ochre;
  g.beginPath();
  g.moveTo(cx, cy - 20);
  g.bezierCurveTo(cx + 15, cy - 14, cx + 14, cy + 16, cx, cy + 22);
  g.bezierCurveTo(cx - 14, cy + 16, cx - 15, cy - 14, cx, cy - 20);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Tudung
  g.fillStyle = WASH.bark;
  g.beginPath();
  g.moveTo(cx - 11, cy - 15);
  g.quadraticCurveTo(cx, cy - 26, cx + 11, cy - 15);
  g.quadraticCurveTo(cx, cy - 11, cx - 11, cy - 15);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.4;
  g.stroke();

  // Tekstur tudung
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.8;
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(cx + i * 3.8, cy - 19);
    g.lineTo(cx + i * 4.6, cy - 13);
    g.stroke();
  }

  // Urat sayap
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.75;
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 3; i++) {
      g.beginPath();
      g.moveTo(cx + side * 5, cy - 2 + i * 2);
      g.lineTo(cx + side * (12 + i * 4), cy - 6 + i * 4);
      g.stroke();
    }
  }

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  g.beginPath();
  g.moveTo(cx, cy - 24);
  g.lineTo(cx + 1, cy - 33);
  g.stroke();
};

/** 9. Apel — bulat dengan lekuk atas, tangkai, daun kecil. */
P.apel = (g, w) => {
  const cx = 50;
  const cy = 56;
  const r = 25;

  g.fillStyle = WASH.rust;
  g.beginPath();
  g.moveTo(cx, cy - r + 4);
  g.bezierCurveTo(cx + r * 1.15, cy - r * 1.05, cx + r * 1.2, cy + r * 0.95, cx, cy + r);
  g.bezierCurveTo(cx - r * 1.2, cy + r * 0.95, cx - r * 1.15, cy - r * 1.05, cx, cy - r + 4);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.6;
  g.stroke();

  // Lekuk atas
  g.strokeStyle = INK;
  g.lineWidth = w * 1.3;
  g.beginPath();
  g.moveTo(cx - 7, cy - r + 2);
  g.quadraticCurveTo(cx, cy - r + 10, cx + 7, cy - r + 2);
  g.stroke();

  // Tangkai
  g.lineWidth = w * 2;
  g.beginPath();
  g.moveTo(cx, cy - r + 4);
  g.quadraticCurveTo(cx + 3, cy - r - 10, cx + 7, cy - r - 15);
  g.stroke();

  // Daun
  g.fillStyle = WASH.sage;
  leafShape(g, cx + 5, cy - r - 12, 20, 7, -0.5, 1.5);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.1;
  g.stroke();

  // Kilau
  g.strokeStyle = 'rgba(239, 230, 204, 0.55)';
  g.lineWidth = w * 2.2;
  g.beginPath();
  g.arc(cx - 7, cy - 6, 12, Math.PI * 1.05, Math.PI * 1.5);
  g.stroke();
};

/** 10. Beri — gugusan buah dengan kilau. */
P.beri = (g, w) => {
  const berries = [
    [50, 56, 12],
    [36, 66, 10],
    [64, 66, 10],
    [43, 44, 9],
    [58, 45, 8.5],
  ];

  for (const [x, y, r] of berries) {
    g.fillStyle = WASH.plum;
    disc(g, x, y, r);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.3;
    g.stroke();

    g.fillStyle = 'rgba(239, 230, 204, 0.6)';
    disc(g, x - r * 0.32, y - r * 0.34, r * 0.24);
    g.fill();
  }

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.7;
  g.beginPath();
  g.moveTo(43, 44);
  g.quadraticCurveTo(48, 32, 54, 26);
  g.moveTo(58, 45);
  g.quadraticCurveTo(56, 34, 54, 26);
  g.stroke();

  // Daun kecil
  g.fillStyle = WASH.sageDeep;
  leafShape(g, 54, 26, 18, 6, -0.7, 1);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1;
  g.stroke();
};

/** 11. Rumput — tujuh helai memancar. */
P.rumput = (g, w) => {
  const bx = 50;
  const by = 88;
  const blades = [
    [-1.32, 62, 5.4], [-0.92, 70, 4.8], [-0.5, 74, 5.2],
    [0, 76, 5.6],
    [0.5, 74, 5.2], [0.92, 70, 4.8], [1.32, 62, 5.4],
  ];

  for (const [a, len, wid] of blades) {
    g.fillStyle = WASH.olive;
    leafShape(g, bx, by, len, wid, -Math.PI / 2 + a, 4);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.1;
    g.stroke();
  }

  // Alas
  g.strokeStyle = INK;
  g.lineWidth = w * 1.6;
  g.beginPath();
  g.moveTo(bx - 18, by + 2);
  g.quadraticCurveTo(bx, by + 7, bx + 18, by + 2);
  g.stroke();
};

/** 12. Kaktus — kolom dengan dua lengan dan duri. */
P.kaktus = (g, w) => {
  const cx = 50;
  const baseY = 88;

  g.fillStyle = WASH.sageDeep;

  // Batang utama
  g.beginPath();
  g.moveTo(cx - 9, baseY);
  g.lineTo(cx - 9, 36);
  g.quadraticCurveTo(cx, 28, cx + 9, 36);
  g.lineTo(cx + 9, baseY);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Lengan kiri
  g.fillStyle = WASH.sageDeep;
  g.beginPath();
  g.moveTo(cx - 9, 62);
  g.lineTo(cx - 22, 62);
  g.quadraticCurveTo(cx - 29, 62, cx - 29, 55);
  g.lineTo(cx - 29, 46);
  g.quadraticCurveTo(cx - 29, 40, cx - 23, 40);
  g.quadraticCurveTo(cx - 17, 40, cx - 17, 46);
  g.lineTo(cx - 17, 54);
  g.lineTo(cx - 9, 54);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.4;
  g.stroke();

  // Lengan kanan
  g.fillStyle = WASH.sageDeep;
  g.beginPath();
  g.moveTo(cx + 9, 54);
  g.lineTo(cx + 21, 54);
  g.quadraticCurveTo(cx + 28, 54, cx + 28, 47);
  g.lineTo(cx + 28, 40);
  g.quadraticCurveTo(cx + 28, 34, cx + 22, 34);
  g.quadraticCurveTo(cx + 16, 34, cx + 16, 40);
  g.lineTo(cx + 16, 46);
  g.lineTo(cx + 9, 46);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.4;
  g.stroke();

  // Duri
  g.strokeStyle = INK;
  g.lineWidth = w * 0.85;
  for (let y = 40; y < baseY - 4; y += 9) {
    g.beginPath();
    g.moveTo(cx - 9, y); g.lineTo(cx - 13, y - 3);
    g.moveTo(cx + 9, y); g.lineTo(cx + 13, y - 3);
    g.stroke();
  }
  for (let y = 46; y < 60; y += 7) {
    g.beginPath();
    g.moveTo(cx - 29, y); g.lineTo(cx - 33, y - 3);
    g.moveTo(cx + 28, y); g.lineTo(cx + 32, y - 3);
    g.stroke();
  }

  // Bunga kecil di puncak
  g.fillStyle = WASH.rose;
  disc(g, cx, 27, 5);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.1;
  g.stroke();
};

/** 13. Teratai — kelopak membulat berlapis dengan daun alas. */
P.teratai = (g, w) => {
  const cx = 50;
  const cy = 46;

  // Daun alas (digambar dulu supaya bunga menimpa)
  g.fillStyle = WASH.moss;
  g.beginPath();
  g.ellipse(cx, cy + 34, 32, 8.5, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.3;
  g.stroke();

  // Lengkung daun alas
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.8;
  for (const dx of [-16, 0, 16]) {
    g.beginPath();
    g.moveTo(cx + dx * 0.2, cy + 34);
    g.lineTo(cx + dx, cy + 31);
    g.stroke();
  }

  // Lapis luar: kelopak membulat lebar
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 8;
    g.fillStyle = i % 2 ? WASH.rose : 'rgba(206, 158, 150, 0.48)';
    petal(g, cx, cy, a, 4, 27, 9);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.2;
    g.stroke();
  }

  // Lapis dalam: kelopak lebih kecil, nada lebih terang
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + 0.32;
    g.fillStyle = 'rgba(222, 182, 174, 0.70)';
    petal(g, cx, cy, a, 3, 17, 6.5);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.05;
    g.stroke();
  }

  // Pusat
  g.fillStyle = WASH.ochre;
  disc(g, cx, cy, 6);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.3;
  g.stroke();

  g.fillStyle = INK;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    disc(g, cx + Math.cos(a) * 2.6, cy + Math.sin(a) * 2.6, 0.85);
    g.fill();
  }
};

/** 14. Lonceng — tangkai tegak dengan tiga bunga lonceng menggantung. */
P.lonceng = (g, w) => {
  // Tangkai utama tegak, sedikit melengkung
  g.strokeStyle = INK;
  g.lineWidth = w * 1.8;
  g.beginPath();
  g.moveTo(50, 94);
  g.quadraticCurveTo(48, 60, 52, 26);
  g.stroke();

  // Tiga lonceng menggantung dari cabang pendek
  const bells = [
    { x: 32, y: 46, s: 0.92, from: [48, 52] },
    { x: 52, y: 34, s: 1.02, from: [50, 36] },
    { x: 70, y: 50, s: 0.88, from: [51, 56] },
  ];

  for (const b of bells) {
    const s = b.s;
    const bx = b.x;
    const by = b.y;

    // Cabang
    g.strokeStyle = INK;
    g.lineWidth = w * 1.25;
    g.beginPath();
    g.moveTo(b.from[0], b.from[1]);
    g.quadraticCurveTo((b.from[0] + bx) / 2, b.from[1] - 6, bx, by - 10 * s);
    g.stroke();

    // Badan lonceng: menyempit di atas, melebar di mulut
    g.fillStyle = WASH.plum;
    g.beginPath();
    g.moveTo(bx - 3.5 * s, by - 10 * s);
    g.bezierCurveTo(bx - 12 * s, by - 5 * s, bx - 11 * s, by + 10 * s, bx - 9 * s, by + 13 * s);
    // Mulut melebar dengan lekuk
    g.quadraticCurveTo(bx - 5 * s, by + 16 * s, bx, by + 16 * s);
    g.quadraticCurveTo(bx + 5 * s, by + 16 * s, bx + 9 * s, by + 13 * s);
    g.bezierCurveTo(bx + 11 * s, by + 10 * s, bx + 12 * s, by - 5 * s, bx + 3.5 * s, by - 10 * s);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.3;
    g.stroke();

    // Kelopak mahkota di mulut: tiga lengkung
    g.strokeStyle = INK;
    g.lineWidth = w * 1.1;
    for (const dx of [-6, 0, 6]) {
      g.beginPath();
      g.moveTo(bx + dx * s, by + 13 * s);
      g.quadraticCurveTo(bx + dx * 1.15 * s, by + 19 * s, bx + dx * 1.25 * s, by + 15 * s);
      g.stroke();
    }

    // Urat tengah
    g.strokeStyle = INK_FAINT;
    g.lineWidth = w * 0.7;
    g.beginPath();
    g.moveTo(bx, by - 9 * s);
    g.lineTo(bx, by + 12 * s);
    g.stroke();
  }

  // Dua daun di pangkal
  for (const side of [-1, 1]) {
    g.fillStyle = WASH.moss;
    leafShape(g, 50, 78, 22, 6, side > 0 ? -0.35 : Math.PI + 0.35, 2);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.1;
    g.stroke();
  }
};

/** 15. Maple — lima cuping dengan urat menjari. */
P.maple = (g, w) => {
  const cx = 50;
  const cy = 46;

  g.fillStyle = WASH.ochre;
  g.beginPath();
  g.moveTo(cx, cy - 36);
  // Cuping kanan atas
  g.quadraticCurveTo(cx + 8, cy - 22, cx + 16, cy - 26);
  g.quadraticCurveTo(cx + 12, cy - 12, cx + 22, cy - 10);
  // Cuping kanan
  g.quadraticCurveTo(cx + 34, cy - 2, cx + 30, cy + 10);
  g.quadraticCurveTo(cx + 20, cy + 8, cx + 16, cy + 16);
  // Cuping bawah kanan
  g.quadraticCurveTo(cx + 12, cy + 26, cx + 4, cy + 28);
  g.lineTo(cx, cy + 20);
  g.lineTo(cx - 4, cy + 28);
  g.quadraticCurveTo(cx - 12, cy + 26, cx - 16, cy + 16);
  g.quadraticCurveTo(cx - 20, cy + 8, cx - 30, cy + 10);
  g.quadraticCurveTo(cx - 34, cy - 2, cx - 22, cy - 10);
  g.quadraticCurveTo(cx - 12, cy - 12, cx - 16, cy - 26);
  g.quadraticCurveTo(cx - 8, cy - 22, cx, cy - 36);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.45;
  g.stroke();

  // Urat menjari
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.9;
  g.beginPath();
  g.moveTo(cx, cy + 20); g.lineTo(cx, cy - 30);
  g.moveTo(cx, cy + 20); g.lineTo(cx + 24, cy - 2);
  g.moveTo(cx, cy + 20); g.lineTo(cx - 24, cy - 2);
  g.moveTo(cx, cy + 20); g.lineTo(cx + 10, cy + 22);
  g.moveTo(cx, cy + 20); g.lineTo(cx - 10, cy + 22);
  g.stroke();

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  g.beginPath();
  g.moveTo(cx, cy + 20);
  g.lineTo(cx, cy + 38);
  g.stroke();
};

/** 16. Tunas — dua kotiledon dan dua daun kecil. */
P.tunas = (g, w) => {
  const cx = 50;

  // Batang
  g.strokeStyle = INK;
  g.lineWidth = w * 2;
  stem(g, cx, 88, cx, 44, 3);
  g.stroke();

  // Kotiledon
  g.fillStyle = WASH.sage;
  leafShape(g, cx, 62, 26, 10, Math.PI * 1.08, -3);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.25;
  g.stroke();

  g.fillStyle = WASH.sage;
  leafShape(g, cx, 62, 26, 10, Math.PI * 1.92, 3);
  g.fill();
  g.stroke();

  // Daun sejati
  g.fillStyle = WASH.sageDeep;
  leafShape(g, cx, 46, 20, 7.5, Math.PI * 1.22, -2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.15;
  g.stroke();

  g.fillStyle = WASH.sageDeep;
  leafShape(g, cx, 46, 20, 7.5, Math.PI * 1.78, 2);
  g.fill();
  g.stroke();

  // Tanah
  g.strokeStyle = INK;
  g.lineWidth = w * 1.7;
  g.beginPath();
  g.moveTo(cx - 16, 88);
  g.quadraticCurveTo(cx, 93, cx + 16, 88);
  g.stroke();
};

/** 17. Kerucut pinus — sisik bertumpuk. */
P.kerucut = (g, w) => {
  const cx = 50;
  const top = 22;
  const bot = 82;

  // Badan
  g.fillStyle = WASH.bark;
  g.beginPath();
  g.moveTo(cx, top);
  g.quadraticCurveTo(cx + 18, top + 14, cx + 14, top + 32);
  g.quadraticCurveTo(cx + 11, bot - 6, cx, bot);
  g.quadraticCurveTo(cx - 11, bot - 6, cx - 14, top + 32);
  g.quadraticCurveTo(cx - 18, top + 14, cx, top);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Sisik: baris berselang
  g.strokeStyle = INK;
  g.lineWidth = w * 1.05;
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const y = top + 8 + t * (bot - top - 12);
    const halfW = 12.5 * (1 - Math.abs(t - 0.42) * 0.62);
    const n = r % 2 === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = cx - halfW + ((i + (r % 2 ? 0.5 : 0)) / n) * halfW * 2;
      g.beginPath();
      g.moveTo(x - halfW / n * 0.85, y);
      g.quadraticCurveTo(x, y + 7, x + halfW / n * 0.85, y);
      g.stroke();
    }
  }

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  g.beginPath();
  g.moveTo(cx, top);
  g.lineTo(cx, top - 9);
  g.stroke();
};

/** 18. Dandelion — bola benih memancar. */
P.dandelion = (g, w) => {
  const cx = 50;
  const cy = 40;
  const R = 30;

  // Bola
  g.fillStyle = 'rgba(239, 230, 204, 0.40)';
  disc(g, cx, cy, R);
  g.fill();

  g.strokeStyle = INK;
  g.lineWidth = w * 1.2;
  g.stroke();

  // Benih memancar
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    g.strokeStyle = INK_FAINT;
    g.lineWidth = w * 0.75;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9);
    g.lineTo(x, y);
    g.stroke();

    // Parasut kecil
    g.strokeStyle = INK;
    g.lineWidth = w * 0.85;
    g.beginPath();
    g.moveTo(x - Math.cos(a + 1.1) * 3.4, y - Math.sin(a + 1.1) * 3.4);
    g.lineTo(x, y);
    g.lineTo(x - Math.cos(a - 1.1) * 3.4, y - Math.sin(a - 1.1) * 3.4);
    g.stroke();
  }

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.8;
  stem(g, cx, cy + R, cx - 4, 90, 7);
  g.stroke();
};

/** 19. Bambu — batang beruas dengan buku jelas dan daun panjang. */
P.bambu = (g, w) => {
  const cx = 40;

  // Batang: dua ruas dengan lekuk di buku
  g.fillStyle = WASH.olive;
  g.beginPath();
  g.moveTo(cx - 7, 90);
  g.lineTo(cx - 7, 56);
  g.quadraticCurveTo(cx - 7, 53, cx, 53);
  g.quadraticCurveTo(cx + 7, 53, cx + 7, 56);
  g.lineTo(cx + 7, 90);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.4;
  g.stroke();

  g.fillStyle = WASH.olive;
  g.beginPath();
  g.moveTo(cx - 7, 52);
  g.lineTo(cx - 7, 26);
  g.quadraticCurveTo(cx - 7, 22, cx, 22);
  g.quadraticCurveTo(cx + 7, 22, cx + 7, 26);
  g.lineTo(cx + 7, 52);
  g.closePath();
  g.fill();
  g.stroke();

  // Buku ruas: dua garis rapat, bukan garis tunggal (itu yang bikin terlihat
  // seperti tangga).
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  for (const y of [53, 54.5]) {
    g.beginPath();
    g.moveTo(cx - 8, y);
    g.lineTo(cx + 8, y);
    g.stroke();
  }

  // Kilau batang
  g.strokeStyle = 'rgba(239, 230, 204, 0.30)';
  g.lineWidth = w * 1.6;
  g.beginPath();
  g.moveTo(cx - 3, 60);
  g.lineTo(cx - 3, 86);
  g.stroke();

  // Daun panjang, tiga arah
  for (const [y, a, l] of [[30, -0.42, 34], [38, 0.10, 30], [46, 0.52, 26]]) {
    g.fillStyle = WASH.moss;
    leafShape(g, cx + 6, y, l, 5.4, a, 2.5);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.1;
    g.stroke();

    g.strokeStyle = INK_FAINT;
    g.lineWidth = w * 0.7;
    g.beginPath();
    g.moveTo(cx + 6, y);
    g.lineTo(cx + 6 + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
};

/** 20. Gandum — bulir bertingkat dengan kumis. */
P.gandum = (g, w) => {
  const cx = 50;

  // Batang
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  g.beginPath();
  g.moveTo(cx, 92);
  g.lineTo(cx, 60);
  g.stroke();

  // Bulir
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const y = 24 + r * 8.5;
    for (const side of [-1, 1]) {
      const x = cx + side * 5.5;
      g.fillStyle = WASH.ochre;
      leafShape(g, x, y + 8, 11, 4.6, -Math.PI / 2 + side * 0.42, 1.4);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = w * 1.05;
      g.stroke();
    }
  }

  // Kumis
  g.strokeStyle = INK;
  g.lineWidth = w * 0.85;
  for (let r = 0; r < rows; r++) {
    const y = 24 + r * 8.5;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + side * 8, y + 3);
      g.lineTo(cx + side * 15, y - 9);
      g.stroke();
    }
  }

  // Ujung
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.beginPath();
  g.moveTo(cx, 24);
  g.lineTo(cx, 14);
  g.stroke();
};

/** 21. Tulip — cangkir tiga kelopak. */
P.tulip = (g, w) => {
  const cx = 50;

  // Kelopak belakang
  g.fillStyle = 'rgba(178, 112, 96, 0.55)';
  g.beginPath();
  g.moveTo(cx - 14, 46);
  g.quadraticCurveTo(cx - 16, 24, cx, 20);
  g.quadraticCurveTo(cx + 16, 24, cx + 14, 46);
  g.quadraticCurveTo(cx, 52, cx - 14, 46);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.35;
  g.stroke();

  // Kelopak depan kiri
  g.fillStyle = WASH.rust;
  g.beginPath();
  g.moveTo(cx - 14, 46);
  g.quadraticCurveTo(cx - 18, 26, cx - 4, 22);
  g.quadraticCurveTo(cx - 2, 36, cx - 2, 48);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.25;
  g.stroke();

  // Kelopak depan kanan
  g.fillStyle = WASH.rust;
  g.beginPath();
  g.moveTo(cx + 14, 46);
  g.quadraticCurveTo(cx + 18, 26, cx + 4, 22);
  g.quadraticCurveTo(cx + 2, 36, cx + 2, 48);
  g.closePath();
  g.fill();
  g.stroke();

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 1.9;
  stem(g, cx, 48, cx + 3, 90, 5);
  g.stroke();

  // Daun panjang
  g.fillStyle = WASH.moss;
  leafShape(g, cx + 2, 74, 30, 8, -0.95, 3);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.2;
  g.stroke();
};

/** 22. Labu — bentuk pir dengan rusuk. */
P.labu = (g, w) => {
  const cx = 50;

  g.fillStyle = WASH.moss;
  g.beginPath();
  g.moveTo(cx, 26);
  g.bezierCurveTo(cx + 12, 30, cx + 12, 44, cx + 20, 56);
  g.bezierCurveTo(cx + 28, 70, cx + 16, 88, cx, 88);
  g.bezierCurveTo(cx - 16, 88, cx - 28, 70, cx - 20, 56);
  g.bezierCurveTo(cx - 12, 44, cx - 12, 30, cx, 26);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.55;
  g.stroke();

  // Rusuk
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 1;
  for (const dx of [-12, 0, 12]) {
    g.beginPath();
    g.moveTo(cx + dx * 0.55, 34);
    g.bezierCurveTo(cx + dx * 1.5, 50, cx + dx * 1.7, 70, cx + dx * 0.9, 86);
    g.stroke();
  }

  // Tangkai
  g.strokeStyle = INK;
  g.lineWidth = w * 2.1;
  g.beginPath();
  g.moveTo(cx, 26);
  g.quadraticCurveTo(cx - 1, 18, cx + 3, 12);
  g.stroke();
};

/** 23. Sakura — lima kelopak berlekuk. */
P.sakura = (g, w) => {
  const cx = 50;
  const cy = 44;

  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const bx = cx + Math.cos(a) * 5;
    const by = cy + Math.sin(a) * 5;
    const tx = cx + Math.cos(a) * 30;
    const ty = cy + Math.sin(a) * 30;
    const nx = -Math.sin(a) * 12;
    const ny = Math.cos(a) * 12;

    g.fillStyle = WASH.rose;
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx + nx, by + ny, tx + nx * 0.6, ty + ny * 0.6);
    // Lekuk di ujung kelopak
    g.quadraticCurveTo(tx, ty - 4, tx - nx * 0.6, ty - ny * 0.6);
    g.quadraticCurveTo(bx - nx, by - ny, bx, by);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.2;
    g.stroke();
  }

  // Benang sari
  g.strokeStyle = INK;
  g.lineWidth = w * 0.9;
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    g.stroke();
  }
  g.fillStyle = INK;
  disc(g, cx, cy, 2.2);
  g.fill();

  g.strokeStyle = INK;
  g.lineWidth = w * 1.7;
  stem(g, cx, cy + 30, cx + 6, 92, -8);
  g.stroke();
};

/** 24. Akar — umbi dengan serabut akar tebal menjuntai. */
P.akar = (g, w) => {
  const cx = 50;

  // Umbi: bulat memanjang ke bawah
  g.fillStyle = WASH.bark;
  g.beginPath();
  g.moveTo(cx, 26);
  g.bezierCurveTo(cx + 17, 31, cx + 18, 48, cx + 7, 55);
  g.bezierCurveTo(cx + 2, 58, cx - 2, 58, cx - 7, 55);
  g.bezierCurveTo(cx - 18, 48, cx - 17, 31, cx, 26);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 1.5;
  g.stroke();

  // Rusuk umbi
  g.strokeStyle = INK_FAINT;
  g.lineWidth = w * 0.9;
  for (const dx of [-6, 0, 6]) {
    g.beginPath();
    g.moveTo(cx + dx * 0.35, 32);
    g.quadraticCurveTo(cx + dx * 1.15, 44, cx + dx * 0.55, 54);
    g.stroke();
  }

  // Serabut akar: tebal di pangkal, menipis di ujung (kesan akar, bukan kaki)
  g.strokeStyle = INK;
  g.lineCap = 'round';
  const roots = [
    [-6, 55, -18, 84, 2.2],
    [-2, 57, -5, 90, 2.0],
    [2, 57, 5, 90, 2.0],
    [6, 55, 18, 84, 2.2],
  ];
  for (const [sx, sy, ex, ey, lw] of roots) {
    // Batang akar
    g.lineWidth = w * lw;
    g.beginPath();
    g.moveTo(cx + sx, sy);
    g.bezierCurveTo(
      cx + sx + (ex > sx ? 5 : -5), sy + (ey - sy) * 0.4,
      cx + ex + (ex > sx ? -3 : 3), ey - (ey - sy) * 0.3,
      cx + ex, ey,
    );
    g.stroke();

    // Cabang akar halus di sepanjang serabut
    g.lineWidth = w * (lw * 0.45);
    for (const t of [0.35, 0.6]) {
      const px = cx + sx + (ex - sx) * t;
      const py = sy + (ey - sy) * t;
      const dir = ex > sx ? 1 : -1;
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(px + dir * 7, py + 5, px + dir * 9, py + 12);
      g.stroke();
    }
  }

  // Tangkai pendek + dua daun di atas umbi
  g.strokeStyle = INK;
  g.lineWidth = w * 1.7;
  g.beginPath();
  g.moveTo(cx, 27);
  g.lineTo(cx, 16);
  g.stroke();

  for (const side of [-1, 1]) {
    g.fillStyle = WASH.sage;
    leafShape(g, cx, 18, 16, 5.6, -Math.PI / 2 + side * 0.62, 1.4);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w * 1.05;
    g.stroke();
  }
};

/* ---------------- API ---------------- */

/** Gambar satu simbol ke konteks 2D. `size` = sisi kotak dalam piksel. */
export function paintSymbol(g: CanvasRenderingContext2D, id: string, size: number): void {
  const painter = P[id];
  if (!painter) return;

  g.save();
  g.scale(size / 100, size / 100);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  painter(g, Math.max(0.9, 100 * 0.019));
  g.restore();
}

export const SYMBOL_IDS = Object.keys(P);

/** True kalau simbol punya penggambar. Dipakai test. */
export function hasSymbol(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(P, id);
}
