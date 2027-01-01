import {
  createLoop,
  gameViewportHeight,
  isEditableTarget,
  safeStorageGet,
  safeStorageSet,
  type GameController,
  type GameHooks,
  type GameStatus,
  type MuteControl,
} from '../engine';
import { createAudio } from './audio';
import { createGame, type GameEvent, type Phase } from './game';
import { createRenderer } from './render';
import { KEY_TO_DIR, gridFor, levelFor, type DirName } from './rules';

const MUTE_KEY = 'gamein.snake.muted';
/** Jarak minimum geser di papan sebelum dihitung sebagai swipe. */
const SWIPE_MIN = 24;
/** Posisi atas HUD yang dianggap ideal saat layar portrait (tinggi header mobile). */
const PREFERRED_TOP = 60;

export interface SnakeHooks extends GameHooks {
  onEnd?: (reason:'wall'|'self'|'won')=>void;
  onMuted?: (muted: boolean) => void;
}

export interface SnakeController extends GameController, MuteControl {
  /** Hitung ulang ukuran papan; dipakai setelah fullscreen atau rotasi layar. */
  relayout(): void;
}

export interface SnakeOptions {
  canvas: HTMLCanvasElement;
  hooks?: SnakeHooks;
}

function toStatus(phase: Phase): GameStatus {
  if (phase === 'playing') return 'playing';
  if (phase === 'paused') return 'paused';
  if (phase === 'over' || phase === 'won') return 'over';
  return 'ready';
}

/**
 * Snake di atas Canvas 2D: grid adaptif (21x15, ditukar jadi 15x21 bila sel
 * hasilnya lebih besar), tiga makanan sekaligus, dan audio sintesis. Mesinnya
 * murni (`game.ts`); modul ini menyambungkannya ke DOM, loop, dan kontrak
 * `GameController` project.
 */
export function createSnake({ canvas, hooks = {} }: SnakeOptions): SnakeController {
  const game = createGame();
  const renderer = createRenderer(canvas);
  const audio = createAudio();

  const host =
    canvas.closest<HTMLElement>('[data-board-surface]') ?? canvas.parentElement ?? canvas;
  const column = canvas.closest<HTMLElement>('[data-game-root]') ?? host;

  let muted = safeStorageGet(MUTE_KEY) === '1';
  audio.setMuted(muted);

  let status: GameStatus = 'ready';
  let lastScore = -1;
  let lastLevel = -1;
  let lastSecond = -1;
  let lastWidth = -1;
  let pendingRelayout = 0;
  let destroyed = false;
  let swipeStart: { x: number; y: number } | null = null;

  function drawNow(): void {
    renderer.draw(game.state, performance.now());
  }

  function emitStatus(): void {
    const next = toStatus(game.state.phase);
    if (next === status) return;
    status = next;
    hooks.onStatus?.(next);
  }

  function emitStats(): void {
    const { score, elapsed } = game.state;

    if (score !== lastScore) {
      lastScore = score;
      hooks.onScore?.(score);
    }

    const level = levelFor(elapsed);
    if (level !== lastLevel) {
      lastLevel = level;
      hooks.onLevel?.(String(level));
    }

    const second = Math.floor(elapsed / 1000);
    if (second !== lastSecond) {
      lastSecond = second;
      hooks.onTime?.(second);
    }
  }

  function handleEvent(event: GameEvent): void {
    if (event.type === 'eat') {
      const head = game.state.cells[0];
      if (head) renderer.burstAtCell(head.x, head.y, '#C6F24E', 8);
      if (event.gain >= 50) audio.sfx.gold();
      else if (event.gain > 0) audio.sfx.eat();
      else audio.sfx.poison();
      return;
    }

    if (event.type === 'die') {
      hooks.onEnd?.(event.reason ?? 'wall');
      const head = game.state.cells[0];
      if (head) renderer.burstAtCell(head.x, head.y, '#FF5C5C', 18);
      audio.sfx.die();
      return;
    }

    hooks.onEnd?.('won');
    audio.sfx.win();
  }

  const loop = createLoop((dtSeconds) => {
    const dt = dtSeconds * 1000;
    const now = performance.now();

    for (const event of game.update(dt, now)) handleEvent(event);

    if (game.state.phase === 'playing') {
      if (now >= game.state.blinkAt) game.state.blinkAt = now + 2200 + Math.random() * 4200;
      if (now >= game.state.tongueAt) game.state.tongueAt = now + 3000 + Math.random() * 5000;
    }

    game.state.progress = game.stepProgress();
    renderer.updateParticles(dt);
    renderer.draw(game.state, now);
    emitStats();
    emitStatus();
  });

  /* ---------------- Layout ---------------- */

  /**
   * Apakah layar lebih tinggi daripada lebar (HP/tablet portrait). Di kondisi
   * ini chrome di atas papan memakan banyak ruang, jadi papan dihitung seolah
   * sudah digulir ke bawah header — lihat `ensureVisible`.
   */
  function isPortraitViewport(): boolean {
    return window.innerHeight > window.innerWidth;
  }

  /**
   * Ruang yang benar-benar tersedia untuk papan.
   *
   * Dua rezim, karena kebutuhan layarnya berbeda:
   *
   * - **HP (viewport portrait):** tombol arah memakan ~190 px di bawah papan,
   *   dan tombol itu harus terlihat bersamaan dengan papan. Jadi ruang d-pad
   *   disisihkan, dan HUD ditempatkan tepat di bawah header (lihat
   *   `ensureVisible`) supaya judul halaman tidak ikut memakan tinggi.
   * - **Layar lebar:** d-pad tersembunyi, jadi papan boleh lebih besar dan
   *   halaman menggulir sedikit bila perlu — sama seperti Breakout.
   */
  function availableSize(): { width: number; height: number } {
    // Lebar diambil dari kolom halaman, bukan dari bingkai papan. Bingkai papan
    // mengikuti ukuran kanvas (hug), jadi memakainya sebagai sumber ukuran akan
    // membuat papan menyusut sedikit tiap relayout.
    const width = Math.max(160, column.clientWidth);
    const portrait = isPortraitViewport();

    const hudHeight = document.querySelector<HTMLElement>('[data-game-hud]')?.offsetHeight ?? 0;
    // Posisi papan relatif viewport. Relayout tidak dipicu oleh gulir, jadi
    // nilai ini stabil di antara perubahan ukuran.
    const boardTop = host.getBoundingClientRect().top;
    const top = portrait ? PREFERRED_TOP + hudHeight : boardTop;

    let below = 24;
    const foot = document.querySelector('[data-board-foot]');
    if (foot) below += foot.getBoundingClientRect().height + 12;

    const touch = document.querySelector('[data-touch-controls]');
    const touchHeight =
      touch && getComputedStyle(touch).display !== 'none' ? touch.getBoundingClientRect().height : 0;
    below += touchHeight > 0 ? touchHeight + 20 : 0;

    const foldRoom = gameViewportHeight() - top - below;
    // Di layar lebar papan tidak dipaksa muat satu layar; kalau dipaksa, papan
    // jadi jauh lebih kecil daripada lebar kolom yang tersedia.
    const room = portrait ? foldRoom : Math.max(foldRoom, window.innerHeight * 0.6);

    return { width, height: Math.max(180, room) };
  }

  function relayout(force = false): void {
    if (destroyed) return;

    const size = availableSize();
    const grid = gridFor(size.width, size.height, { cols: game.state.cols, rows: game.state.rows });
    const changed = game.setGrid(grid.cols, grid.rows);

    // Papan berganti bentuk (rotasi layar atau lebar berubah). Ronde tidak
    // diulang — state sudah ditransposisi — tetapi permainan dijeda supaya
    // pemain tidak kehilangan kendali saat papan berubah di tengah langkah.
    if (changed && game.state.phase === 'playing') pauseGame();

    renderer.layout(size.width, size.height, grid);
    lastWidth = size.width;

    if (changed || force) emitStatus();
    // Kanvas baru saja di-reset oleh layout(), jadi selalu gambar ulang.
    drawNow();
  }

  function scheduleRelayout(delay = 80): void {
    if (pendingRelayout) window.clearTimeout(pendingRelayout);
    pendingRelayout = window.setTimeout(() => {
      pendingRelayout = 0;
      relayout();
    }, delay);
  }

  /**
   * Pastikan HUD, papan, keterangan, dan tombol arah terlihat bersamaan.
   *
   * Di layar portrait, chrome di atas papan (header halaman, judul, HUD)
   * menghabiskan ruang layar, sehingga papan dan d-pad tidak muat sekaligus
   * pada posisi gulir awal. Menggulir judul halaman keluar layar (judul tidak
   * dibutuhkan saat bermain) membuat HUD, papan, dan d-pad muat bersamaan —
   * tanpa mengubah desain HUD.
   */
  function ensureVisible(): void {
    if (document.fullscreenElement) return;

    const touch = document.querySelector('[data-touch-controls]');
    const touchVisible = Boolean(touch && getComputedStyle(touch).display !== 'none');
    // Hanya relevan di perangkat sentuh. Di layar lebar tidak ada d-pad yang
    // perlu dijangkau, dan menggulir otomatis hanya akan menyembunyikan judul
    // halaman tanpa manfaat — perilaku itu sama dengan Breakout.
    if (!touchVisible || !touch) return;

    const hud = document.querySelector<HTMLElement>('[data-game-hud]');
    const anchor = hud ?? host;
    const rect = anchor.getBoundingClientRect();
    const header = document.querySelector<HTMLElement>('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;

    const foot = document.querySelector('[data-board-foot]');
    const footHeight = foot ? foot.getBoundingClientRect().height : 0;
    const touchHeight = touch.getBoundingClientRect().height;

    const boardBottom = host.getBoundingClientRect().bottom;
    const fitsNow =
      rect.top >= headerHeight - 1 &&
      boardBottom + footHeight + touchHeight + 24 <= gameViewportHeight();
    if (fitsNow) return;

    window.scrollTo({
      top: Math.max(0, window.scrollY + rect.top - headerHeight, window.scrollY + touch.getBoundingClientRect().bottom - gameViewportHeight() + 8),
      behavior: 'instant',
    });
    relayout();
  }

  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          // Hanya lebar kolom yang menentukan; tinggi berubah karena papan sendiri.
          if (Math.abs(column.clientWidth - lastWidth) < 1) return;
          scheduleRelayout(0);
        })
      : null;
  observer?.observe(column);

  /* ---------------- Input ---------------- */

  function handleDir(name: DirName): void {
    if(game.state.phase==='idle') column.querySelector<HTMLButtonElement>('[data-game-start]')?.click();
    if (game.state.phase !== 'playing') return;
    if (game.turn(name)) {
      hooks.onAction?.(name);
      audio.sfx.turn();
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;

    const dir = KEY_TO_DIR[event.key];
    if (dir) {
      event.preventDefault();
      handleDir(dir);
      return;
    }

    if (event.key === 'm' || event.key === 'M') {
      event.preventDefault();
      setMuted(!muted);
    }
  }

  function onPointerDown(event: PointerEvent): void {
    swipeStart = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent): void {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;

    if (Math.hypot(dx, dy) < SWIPE_MIN) return;
    if (Math.abs(dx) > Math.abs(dy)) handleDir(dx > 0 ? 'right' : 'left');
    else handleDir(dy > 0 ? 'down' : 'up');
  }

  function onResize(): void {
    scheduleRelayout(60);
  }

  /**
   * Rotasi layar menukar grid 21x15 <-> 15x21. Ronde tidak diulang (state
   * ditransposisi); penjedaan ditangani `relayout()` saat grid benar-benar
   * berubah, jadi satu jalur untuk rotasi maupun perubahan lebar jendela.
   */
  function onOrientation(): void {
    scheduleRelayout(150);
  }

  function onFullscreen(): void {
    scheduleRelayout(60);
  }

  function setMuted(next: boolean): void {
    muted = next;
    audio.setMuted(next);
    safeStorageSet(MUTE_KEY, next ? '1' : '0');
    hooks.onMuted?.(next);
    if (!next) audio.wake();
  }

  function pauseGame(): void {
    if (!game.pause()) return;
    loop.stop();
    emitStatus();
    drawNow();
  }

  function resumeGame(): void {
    if (!game.resume()) return;
    emitStatus();
    loop.start();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrientation);
  document.addEventListener('fullscreenchange', onFullscreen);
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  canvas.addEventListener('pointerup', onPointerUp, { passive: true });

  relayout(true);
  hooks.onMuted?.(muted);
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.ready.then(() => relayout());
  }

  return {
    start() {
      // Ukuran papan disiapkan lebih dulu: `ensureVisible` bisa menggulir dan
      // mengganti grid, dan kalau itu terjadi setelah ronde dimulai, ronde
      // yang baru berjalan langsung ikut dijeda.
      ensureVisible();
      audio.wake();
      audio.sfx.start();
      game.start(performance.now());
      lastScore = -1;
      lastLevel = -1;
      lastSecond = -1;
      emitStatus();
      emitStats();
      loop.start();
    },
    pause() {
      pauseGame();
    },
    resume() {
      resumeGame();
    },
    reset() {
      loop.stop();
      game.reset();
      lastScore = -1;
      lastLevel = -1;
      lastSecond = -1;
      emitStatus();
      emitStats();
      drawNow();
    },
    relayout() {
      relayout();
    },
    setMuted,
    isMuted() {
      return muted;
    },
    destroy() {
      destroyed = true;
      loop.stop();
      observer?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      document.removeEventListener('fullscreenchange', onFullscreen);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      if (pendingRelayout) window.clearTimeout(pendingRelayout);
      renderer.destroy();
    },
    status() {
      return status;
    },
  };
}
