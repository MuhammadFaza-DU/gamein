import type { GameState } from './game';

/**
 * Palet papan Snake. Sengaja tetap gelap di tema terang: papan permainan punya
 * identitas sendiri, dan kontras ular/rumput (5,46:1) serta apel/rumput
 * (3,12:1) sudah diukur terhadap latar ini.
 */
const C = {
  // impeccable-disable design-system-color: palet papan game punya kontras terukur
  // (5,46:1 dan 3,12:1, lihat komentar di atas) dan identitas visual sendiri yang
  // sengaja tetap gelap di kedua tema, bukan bagian dari palet UI sistem.
  border: '#2E3A2C',
  grassDeep: '#122616',
  grassLight: '#1B3A20',
  grassBladeLight: 'rgba(146, 208, 96, 0.16)',
  grassBladeDark: 'rgba(6, 22, 10, 0.30)',
  grassSpeck: 'rgba(198, 242, 78, 0.10)',
  head: '#C6F24E',
  bodyTop: '#C8F055',
  bodyMid: '#A6DC3C',
  bodyBottom: '#6FA424',
  eyeWhite: '#0B100D',
  eyeGlow: '#FFFFFF',
  appleDark: '#C93B3B',
  goldDark: '#D99A2B',
  diamond: '#8BE9FD',
  poison: '#8B5CF6',
  bomb: '#4B5563',
  mystery: '#C6F24E',
  shadow: 'rgba(0, 0, 0, 0.4)',
} as const;

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  r: number;
}

export interface Renderer {
  layout(availWidth: number, availHeight: number, grid: { cols: number; rows: number }): {
    width: number;
    height: number;
  };
  draw(state: GameState, now: number): void;
  burst(x: number, y: number, color: string, count?: number): void;
  burstAtCell(gx: number, gy: number, color: string, count?: number): void;
  updateParticles(dt: number): void;
  destroy(): void;
  readonly cell: number;
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const maybeCtx = canvas.getContext('2d', { alpha: false });
  if (!maybeCtx) throw new Error('Canvas 2D tidak tersedia');
  const ctx: CanvasRenderingContext2D = maybeCtx;

  let cols = 21;
  let rows = 15;
  let cell = 24;
  let ox = 0;
  let oy = 0;
  let dpr = 1;
  let width = 0;
  let height = 0;
  let grassCanvas: HTMLCanvasElement | null = null;

  const mq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reduced = mq?.matches ?? false;
  const onMotionChange = (event: MediaQueryListEvent) => {
    reduced = event.matches;
  };
  mq?.addEventListener('change', onMotionChange);

  function layout(
    availWidth: number,
    availHeight: number,
    grid: { cols: number; rows: number },
  ): { width: number; height: number } {
    cols = grid.cols;
    rows = grid.rows;

    const pad = 2;
    const raw = Math.min((availWidth - pad * 2) / cols, (availHeight - pad * 2) / rows);
    cell = Math.max(12, Math.floor(raw));
    width = cell * cols + pad * 2;
    height = cell * rows + pad * 2;
    ox = pad;
    oy = pad;

    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grassCanvas = null;

    return { width, height };
  }

  const cx = (x: number) => ox + x * cell + cell / 2;
  const cy = (y: number) => oy + y * cell + cell / 2;

  /* ---------------- Papan: rumput ---------------- */

  /** Hash deterministik supaya helai rumput tidak bergetar tiap frame. */
  function hash2(x: number, y: number, seed: number): number {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function drawBlade(
    g: CanvasRenderingContext2D,
    bx: number,
    by: number,
    len: number,
    lean: number,
    lineWidth: number,
    color: string,
  ): void {
    g.strokeStyle = color;
    g.lineWidth = lineWidth;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx + lean * 0.35, by - len * 0.6, bx + lean, by - len);
    g.stroke();
  }

  /** Rumput dibakar sekali per layout, bukan digambar ulang tiap frame. */
  function buildGrass(): void {
    const surface = document.createElement('canvas');
    surface.width = Math.max(1, Math.round(width * dpr));
    surface.height = Math.max(1, Math.round(height * dpr));
    const g = surface.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bx = ox;
    const by = oy;
    const bw = cols * cell;
    const bh = rows * cell;

    g.fillStyle = C.grassDeep;
    g.fillRect(0, 0, width, height);

    g.fillStyle = C.grassLight;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if ((x + y) % 2 === 0) g.fillRect(bx + x * cell, by + y * cell, cell, cell);
      }
    }

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const originX = bx + x * cell;
        const originY = by + y * cell;

        for (let k = 0; k < 3; k += 1) {
          const r1 = hash2(x, y, k * 7 + 1);
          const r2 = hash2(x, y, k * 7 + 2);
          const r3 = hash2(x, y, k * 7 + 3);

          const px = originX + r1 * cell;
          const py = originY + (0.35 + r2 * 0.62) * cell;
          const len = cell * (0.18 + r3 * 0.26);
          const lean = (r2 - 0.5) * cell * 0.42;
          const lineWidth = Math.max(1, cell * 0.035);

          drawBlade(g, px, py, len, lean, lineWidth, r1 > 0.45 ? C.grassBladeLight : C.grassBladeDark);
        }

        if (hash2(x, y, 91) > 0.86) {
          g.fillStyle = C.grassSpeck;
          g.beginPath();
          g.arc(
            originX + hash2(x, y, 92) * cell,
            originY + hash2(x, y, 93) * cell,
            Math.max(1, cell * 0.045),
            0,
            Math.PI * 2,
          );
          g.fill();
        }
      }
    }

    const vignette = g.createRadialGradient(
      bx + bw / 2,
      by + bh / 2,
      Math.min(bw, bh) * 0.22,
      bx + bw / 2,
      by + bh / 2,
      Math.max(bw, bh) * 0.74,
    );
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.34)');
    g.fillStyle = vignette;
    g.fillRect(bx, by, bw, bh);

    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 2;
    g.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

    grassCanvas = surface;
  }

  function drawBoard(): void {
    ctx.fillStyle = C.border;
    ctx.fillRect(0, 0, width, height);
    if (!grassCanvas) buildGrass();
    if (grassCanvas) ctx.drawImage(grassCanvas, 0, 0, width, height);
  }

  /* ---------------- Makanan ---------------- */

  function drawApple(
    x: number,
    y: number,
    size: number,
    now: number,
    colors: { light: string; dark: string },
  ): void {
    const r = size * 0.34;
    const bob = reduced ? 0 : Math.sin(now / 420) * size * 0.02;
    const px = x;
    const py = y + bob;

    ctx.fillStyle = C.shadow;
    ctx.beginPath();
    ctx.ellipse(px, py + r * 0.95, r * 0.8, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    const body = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r * 1.15);
    body.addColorStop(0, colors.light);
    body.addColorStop(1, colors.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(px, py - r * 0.55);
    ctx.bezierCurveTo(px + r * 1.05, py - r * 0.95, px + r * 1.12, py + r * 0.55, px, py + r);
    ctx.bezierCurveTo(px - r * 1.12, py + r * 0.55, px - r * 1.05, py - r * 0.95, px, py - r * 0.55);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(px - r * 0.34, py - r * 0.34, r * 0.19, r * 0.3, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6B4A2B';
    ctx.lineWidth = Math.max(1.2, size * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py - r * 0.62);
    ctx.quadraticCurveTo(px + r * 0.1, py - r * 1.05, px + r * 0.3, py - r * 1.15);
    ctx.stroke();

    ctx.fillStyle = '#7AB02C';
    ctx.beginPath();
    ctx.ellipse(px + r * 0.52, py - r * 1.06, r * 0.34, r * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDiamond(x: number, y: number, size: number, now: number): void {
    const s = size * 0.34;
    const spin = reduced ? 0 : Math.sin(now / 700) * 0.18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    const gem = ctx.createLinearGradient(-s, -s, s, s);
    gem.addColorStop(0, '#CFFAFE');
    gem.addColorStop(0.5, C.diamond);
    gem.addColorStop(1, '#3AA8C4');
    ctx.fillStyle = gem;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.78, -s * 0.22);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.78, -s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(-s * 0.78, -s * 0.22);
    ctx.lineTo(s * 0.78, -s * 0.22);
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.stroke();
    ctx.restore();
  }

  function drawBomb(x: number, y: number, size: number, now: number): void {
    const r = size * 0.3;
    const pulse = reduced ? 1 : 1 + Math.sin(now / 180) * 0.06;
    ctx.fillStyle = C.bomb;
    ctx.beginPath();
    ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9CA3AF';
    ctx.lineWidth = Math.max(1.2, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(x + r * 0.5, y - r * 0.8);
    ctx.quadraticCurveTo(x + r * 0.9, y - r * 1.15, x + r * 0.7, y - r * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#FFC65C';
    ctx.beginPath();
    ctx.arc(x + r * 0.7, y - r * 1.45, r * 0.16 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPoison(x: number, y: number, size: number, now: number): void {
    drawApple(x, y, size, now, { light: '#B79BFF', dark: C.poison });
    const r = size * 0.34;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.2, size * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.3, y - r * 0.3);
    ctx.lineTo(x + r * 0.3, y + r * 0.3);
    ctx.moveTo(x + r * 0.3, y - r * 0.3);
    ctx.lineTo(x - r * 0.3, y + r * 0.3);
    ctx.stroke();
  }

  function drawRainbow(x: number, y: number, size: number, now: number): void {
    const r = size * 0.34;
    const hue = reduced ? 120 : (now / 8) % 360;
    const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    grad.addColorStop(0, `hsl(${hue}, 90%, 62%)`);
    grad.addColorStop(1, `hsl(${(hue + 90) % 360}, 90%, 58%)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawMystery(x: number, y: number, size: number, now: number): void {
    const r = size * 0.32;
    const pulse = reduced ? 1 : 1 + Math.sin(now / 300) * 0.08;
    ctx.fillStyle = C.mystery;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const radius = i % 2 === 0 ? r * pulse : r * 0.62 * pulse;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0B100D';
    ctx.font = `800 ${Math.round(size * 0.34)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y + size * 0.02);
  }

  function drawFood(state: GameState, index: number, now: number): void {
    const food = state.foods[index];
    const x = cx(food.x);
    const y = cy(food.y);

    if (food.ttl) {
      const left = 1 - Math.min(1, (now - food.bornAt) / food.ttl);
      if (left < 1) {
        ctx.strokeStyle = left < 0.3 ? 'rgba(255,92,92,0.85)' : 'rgba(243,246,239,0.4)';
        ctx.lineWidth = Math.max(1.5, cell * 0.055);
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
        ctx.stroke();
      }
    }

    switch (food.kind) {
      case 'gold':
        drawApple(x, y, cell, now, { light: '#FFE1A3', dark: C.goldDark });
        break;
      case 'rare':
        drawApple(x, y, cell, now, { light: '#FFD2A8', dark: '#D97425' });
        break;
      case 'diamond':
        drawDiamond(x, y, cell, now);
        break;
      case 'bomb':
        drawBomb(x, y, cell, now);
        break;
      case 'poison':
        drawPoison(x, y, cell, now);
        break;
      case 'rainbow':
        drawRainbow(x, y, cell, now);
        break;
      case 'mystery':
        drawMystery(x, y, cell, now);
        break;
      default:
        drawApple(x, y, cell, now, { light: '#FF8A8A', dark: C.appleDark });
        break;
    }
  }

  /* ---------------- Ular ---------------- */

  function segmentPos(state: GameState, index: number): Point {
    const current = state.cells[index];
    const previous = state.prev[index] ?? current;
    if (reduced || state.progress >= 1) return { x: cx(current.x), y: cy(current.y) };
    const e = state.progress;
    return {
      x: cx(previous.x) + (cx(current.x) - cx(previous.x)) * e,
      y: cy(previous.y) + (cy(current.y) - cy(previous.y)) * e,
    };
  }

  /**
   * Badan ular digambar sebagai satu stroke dengan gradien vertikal.
   *
   * Satu stroke otomatis membulat di tikungan (tanpa miter), tidak menumpuk
   * lapisan offset, dan tidak punya sambungan — jadi tidak ada pita pucat di
   * dalam badan. Ekor ikut membulat dari `lineCap`.
   *
   * Riwayat: (1) stroke tebal + lapisan kilau offset menghasilkan pita pucat;
   * (2) poligon miter menghasilkan siku tajam; (3) stroke tipis berwarna
   * `bodyBottom` di atas badan menghasilkan kapsul gelap; (4) taper per segmen
   * menghasilkan ekor bertangga. Semua percobaan itu dibuang.
   */
  function drawSnake(state: GameState, now: number): void {
    if (state.cells.length === 0) return;

    const points: Point[] = [];
    for (let i = state.cells.length - 1; i >= 0; i -= 1) points.push(segmentPos(state, i));

    const thickness = cell * 0.76;
    const headR = cell * 0.43;
    const n = points.length;

    const strokeRun = (from: number, to: number, lineWidth: number, style: string | CanvasGradient) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(points[from].x, points[from].y);
      for (let i = from + 1; i <= to; i += 1) ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
    };

    ctx.save();
    ctx.translate(0, cell * 0.07);
    strokeRun(0, n - 1, thickness, 'rgba(0, 0, 0, 0.30)');
    ctx.restore();

    const body = ctx.createLinearGradient(0, oy, 0, oy + rows * cell);
    body.addColorStop(0, C.bodyTop);
    body.addColorStop(0.55, C.bodyMid);
    body.addColorStop(1, C.bodyBottom);
    strokeRun(0, n - 1, thickness, body);

    let top = Number.POSITIVE_INFINITY;
    let bottom = Number.NEGATIVE_INFINITY;
    for (const point of points) {
      if (point.y < top) top = point.y;
      if (point.y > bottom) bottom = point.y;
    }
    top -= thickness;
    bottom += thickness;

    const highlight = ctx.createLinearGradient(0, top, 0, bottom);
    highlight.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    highlight.addColorStop(0.4, 'rgba(255, 255, 255, 0.02)');
    highlight.addColorStop(1, 'rgba(0, 0, 0, 0.10)');
    strokeRun(0, n - 1, thickness * 0.96, highlight);

    const head = points[n - 1];
    const dir = state.dir;

    let headScale = 1;
    if (!reduced && now >= state.tongueAt && now - state.tongueAt < 120) headScale = 1.1;
    const hr = headR * headScale;

    const headGrad = ctx.createLinearGradient(head.x, head.y - hr, head.x, head.y + hr);
    headGrad.addColorStop(0, '#D6FA72');
    headGrad.addColorStop(1, C.head);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(head.x, head.y, hr, 0, Math.PI * 2);
    ctx.fill();

    const px = -dir.y;
    const py = dir.x;
    const eyeOffset = hr * 0.42;
    const forward = hr * 0.3;
    const blinking = now >= state.blinkAt && now < state.blinkAt + 110;
    const tongueOut = now >= state.tongueAt && now < state.tongueAt + 170;

    if (tongueOut) {
      const baseX = head.x + dir.x * hr * 0.8;
      const baseY = head.y + dir.y * hr * 0.8;
      const tipX = head.x + dir.x * hr * 1.55;
      const tipY = head.y + dir.y * hr * 1.55;
      ctx.strokeStyle = '#FF5C5C';
      ctx.lineWidth = Math.max(1.2, cell * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(tipX, tipY);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + px * hr * 0.3 - dir.x * hr * 0.12, tipY + py * hr * 0.3 - dir.y * hr * 0.12);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - px * hr * 0.3 - dir.x * hr * 0.12, tipY - py * hr * 0.3 - dir.y * hr * 0.12);
      ctx.stroke();
    }

    for (const side of [1, -1]) {
      const ex = head.x + dir.x * forward + px * eyeOffset * side;
      const ey = head.y + dir.y * forward + py * eyeOffset * side;
      const er = hr * 0.31;

      ctx.fillStyle = C.eyeGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();

      if (!blinking) {
        ctx.fillStyle = C.eyeWhite;
        ctx.beginPath();
        ctx.arc(ex + dir.x * er * 0.4, ey + dir.y * er * 0.4, er * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ---------------- Partikel ---------------- */

  const particles: Particle[] = [];

  function burst(x: number, y: number, color: string, count = 10): void {
    if (reduced) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 0.6 + Math.random() * 1.6;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color,
        r: 1.5 + Math.random() * 2.5,
      });
    }
  }

  function burstAtCell(gx: number, gy: number, color: string, count?: number): void {
    burst(cx(gx), cy(gy), color, count);
  }

  function updateParticles(dt: number): void {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.x += particle.vx * dt * 0.06;
      particle.y += particle.vy * dt * 0.06;
      particle.vy += dt * 0.0009;
      particle.life -= dt / 620;
      if (particle.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles(): void {
    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, particle.life);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.r * particle.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(state: GameState, now: number): void {
    drawBoard();
    for (let i = 0; i < state.foods.length; i += 1) drawFood(state, i, now);
    if (state.cells.length > 0) drawSnake(state, now);
    drawParticles();
  }

  return {
    layout,
    draw,
    burst,
    burstAtCell,
    updateParticles,
    destroy() {
      mq?.removeEventListener('change', onMotionChange);
    },
    get cell() {
      return cell;
    },
  };
}
