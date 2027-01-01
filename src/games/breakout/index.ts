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
import { createEngine, type GameEvent, type Phase } from './game';
import { createRenderer } from './render';
import { BOOST, CHARGE, COLORS, LEVELS, TIMED_BOOST_KEYS, seamFor } from './rules';

const MUTE_KEY = 'gamein.breakout.muted';

export interface BreakoutHooks extends GameHooks {
  onMuted?: (muted: boolean) => void;
  /** Dipanggil sekali saat ronde berakhir; membedakan tamat dari kalah. */
  onResult?: (result: 'won' | 'lost', score: number) => void;
  /** Level baru dimulai (0-based). */
  onLevelStart?: (level: number) => void;
}

export interface BreakoutController extends GameController, MuteControl {
  /** Hitung ulang ukuran lapangan; dipakai setelah fullscreen atau rotasi. */
  relayout(): void;
}

export interface BreakoutOptions {
  canvas: HTMLCanvasElement;
  hooks?: BreakoutHooks;
}

/**
 * Fase `ready` di mesin berarti "bola menunggu di paddle", bukan "belum mulai".
 * Ronde dianggap berjalan sejak itu, jadi overlay mulai harus hilang — kalau
 * tidak, overlay menutupi papan selama bola menunggu diluncurkan.
 * Fase `idle` adalah keadaan sebelum ronde dimulai.
 */
function toStatus(phase: Phase): GameStatus {
  if (phase === 'idle') return 'ready';
  if (phase === 'paused') return 'paused';
  if (phase === 'gameover' || phase === 'won') return 'over';
  return 'playing';
}

/**
 * Breakout di atas Canvas 2D: lapangan adaptif (13 kolom landscape, 9 portrait),
 * 5 level, boost, dan mekanik Charge & Break. Mesinnya murni (`game.ts`); modul
 * ini menyambungkannya ke DOM, loop, rail charge, dan kontrak `GameController`.
 *
 * Input sentuh = geser di papan (tanpa tombol arah), sesuai keputusan user.
 */
export function createBreakout({ canvas, hooks = {} }: BreakoutOptions): BreakoutController {
  const game = createEngine();
  const renderer = createRenderer(canvas);
  const audio = createAudio();

  const host =
    canvas.closest<HTMLElement>('[data-board-surface]') ?? canvas.parentElement ?? canvas;
  const root = canvas.closest<HTMLElement>('[data-game-root]') ?? host;
  const column = root;
  const rail = root.querySelector<HTMLElement>('[data-charge-rail]');
  const chargeTrack = rail?.querySelector<HTMLElement>('[data-charge-track]') ?? null;
  const chargeFill = rail?.querySelector<HTMLElement>('[data-charge-fill]') ?? null;
  const chipHost = rail?.querySelector<HTMLElement>('[data-boost-chips]') ?? null;

  /** Label chip boost datang dari i18n lewat `data-boost-<key>` pada rail. */
  const boostLabels: Record<string, string> = {
    wide: rail?.dataset.boostWide ?? 'wide',
    slow: rail?.dataset.boostSlow ?? 'slow',
    narrow: rail?.dataset.boostNarrow ?? 'narrow',
  };

  let muted = safeStorageGet(MUTE_KEY) === '1';
  audio.setMuted(muted);

  let status: GameStatus = 'ready';
  let lastScore = -1;
  let lastLevel = '';
  let lastSecond = -1;
  let lastLives = -1;
  let lastWidth = -1;
  let chipSignature = '';
  let pendingRelayout = 0;
  let destroyed = false;
  let overReported = false;
  const held = { left: false, right: false };

  function drawNow(): void {
    renderer.draw(game.state, performance.now());
  }

  function shake(value: number): void {
    game.state.shake = Math.max(game.state.shake, value);
  }

  function emitStatus(): void {
    const next = toStatus(game.state.phase);
    if (next === status) return;
    status = next;
    hooks.onStatus?.(next);
  }

  function emitStats(): void {
    const s = game.state;

    if (s.score !== lastScore) {
      lastScore = s.score;
      hooks.onScore?.(s.score);
    }

    const label = `${Math.min(s.level + 1, LEVELS.length)}/${LEVELS.length}`;
    if (label !== lastLevel) {
      lastLevel = label;
      hooks.onLevel?.(label);
    }

    const second = Math.floor(s.time);
    if (second !== lastSecond) {
      lastSecond = second;
      hooks.onTime?.(second);
    }

    const lives = Math.max(0, s.lives);
    if (lives !== lastLives) {
      lastLives = lives;
      hooks.onLives?.(lives);
    }
  }

  /* ---------------- Rail: charge + chip boost ---------------- */

  function syncRail(): void {
    if (!rail) return;
    const s = game.state;

    const ratio = Math.min(1, s.charge / CHARGE.max);
    if (chargeFill) chargeFill.style.transform = `scaleX(${ratio})`;
    if (chargeTrack) {
      chargeTrack.dataset.ready = s.chargeReady ? '1' : '0';
      chargeTrack.setAttribute('aria-valuenow', String(s.charge));
    }

    syncChips();
  }

  /**
   * Chip hanya dibangun ulang saat daftar boost aktif berubah; angka detiknya
   * diperbarui di tempat. Membangun ulang DOM tiap frame akan membuat
   * `aria-live` berteriak dan memicu reflow 60×/detik.
   */
  function syncChips(): void {
    if (!chipHost) return;

    const active = TIMED_BOOST_KEYS.filter((key) => game.state.boosts[key] > 0);
    const signature = active.join(',');

    if (signature !== chipSignature) {
      chipSignature = signature;
      chipHost.textContent = '';
      for (const key of active) {
        const chip = document.createElement('span');
        chip.dataset.boostChip = key;
        chip.dataset.harmful = BOOST[key].harmful ? 'true' : 'false';

        const label = document.createElement('b');
        label.textContent = boostLabels[key] ?? key;

        const time = document.createElement('span');
        time.dataset.boostTime = '';
        time.textContent = `${Math.ceil(game.state.boosts[key])}s`;

        chip.append(label, time);
        chipHost.append(chip);
      }
    }

    for (const chip of Array.from(chipHost.children)) {
      const key = (chip as HTMLElement).dataset.boostChip;
      if (!key || !(TIMED_BOOST_KEYS as string[]).includes(key)) continue;
      const left = game.state.boosts[key as (typeof TIMED_BOOST_KEYS)[number]];
      const time = chip.querySelector<HTMLElement>('[data-boost-time]');
      if (time) time.textContent = `${Math.ceil(left)}s`;
    }
  }

  /* ---------------- Event → audio, partikel, hasil ---------------- */

  function handleEvents(events: GameEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'launch':
          hooks.onAction?.('launch');
          audio.sfx.launch();
          break;

        case 'paddle':
          audio.sfx.paddle(ev.hit);
          renderer.burstAt(ev.x, game.state.paddle.y, COLORS.lime, 4, 0.5);
          shake(0.16);
          break;

        case 'wall':
          audio.sfx.wall();
          renderer.burstAt(ev.x, ev.y, '#9FB98A', 3, 0.4);
          break;

        case 'brickHit':
          audio.sfx.brickHit();
          renderer.burstAt(ev.x, ev.y, seamFor(ev.hp + 1), 5, 0.7);
          shake(0.14);
          break;

        case 'brickBreak':
          audio.sfx.brickBreak();
          renderer.burstAt(ev.x, ev.y, seamFor(ev.hp), 10, 1);
          renderer.burstAt(ev.x, ev.y, '#5A6348', 5, 0.7);
          shake(0.26);
          break;

        case 'chargeFull':
          audio.sfx.chargeFull();
          break;

        case 'break':
          audio.sfx.breakStart();
          shake(0.5);
          for (const b of game.state.balls) {
            renderer.burstAt(b.x, b.y, '#FFFFFF', 12, 1.3);
          }
          break;

        case 'breakEnd':
          audio.sfx.breakEnd();
          break;

        case 'boost': {
          const harmful = BOOST[ev.boost].harmful;
          audio.sfx.boost(harmful);
          renderer.burstAt(
            game.state.paddle.cx,
            game.state.paddle.y,
            harmful ? COLORS.warn : COLORS.lime,
            10,
            0.9,
          );
          break;
        }

        case 'ballLost':
          audio.sfx.ballLost();
          break;

        case 'lifeLost':
          shake(0.4);
          break;

        case 'levelClear':
          audio.sfx.levelClear();
          renderer.clearParticles();
          break;

        case 'levelStart':
          audio.sfx.start();
          renderer.clearParticles();
          hooks.onLevelStart?.(ev.level);
          break;

        case 'gameover':
          audio.sfx.gameOver();
          reportResult('lost');
          break;

        case 'won':
          audio.sfx.won();
          reportResult('won');
          break;

        default:
          break;
      }
    }
  }

  function reportResult(result: 'won' | 'lost'): void {
    if (overReported) return;
    overReported = true;
    hooks.onResult?.(result, game.state.score);
  }

  /* ---------------- Loop ---------------- */

  function step(dtSeconds: number): void {
    const now = performance.now();
    const dt = dtSeconds;

    const phase = game.state.phase;
    if (phase === 'playing' || phase === 'ready') {
      const speed = game.state.fieldW * 1.75;
      if (held.left) game.movePaddleBy(-speed * dt);
      if (held.right) game.movePaddleBy(speed * dt);
    }

    handleEvents(game.update(dt));

    renderer.updateParticles(dt);
    renderer.draw(game.state, now);
    syncRail();
    emitStats();
    emitStatus();

    // Fase akhir tidak butuh frame lagi: semuanya statis. Menghentikan loop
    // di sini menghemat baterai tanpa mengubah tampilan akhir.
    if (game.state.phase === 'gameover' || game.state.phase === 'won') loop.stop();
  }

  const loop = createLoop(step);

  /* ---------------- Layout ---------------- */

  /**
   * Ruang yang benar-benar tersedia untuk lapangan.
   *
   * `ensureVisible` menggulir HUD tepat di bawah header sebelum bermain, di
   * semua ukuran layar — bukan hanya HP. Alasannya bukan estetika: lapangan
   * Breakout lebih tinggi daripada Snake (rasio 1,52), sehingga kalau judul
   * halaman tetap di atas, paddle di 89,5% tinggi lapangan jatuh di bawah
   * lipatan layar dan tidak bisa dijangkau pemain. Terukur di 1280x900 sebelum
   * perbaikan ini: papan 952x626 mulai di y=398, jadi dasarnya di y=1024.
   */
  function availableSize(assumeScrolled: boolean): { width: number; height: number } {
    const width = Math.max(240, column.clientWidth);
    const inFullscreen = Boolean(document.fullscreenElement);

    const hud = document.querySelector<HTMLElement>('[data-game-hud]');
    const header = document.querySelector<HTMLElement>('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const hudTop = hud ? hud.getBoundingClientRect().top : host.getBoundingClientRect().top;
    const surfaceTop = host.getBoundingClientRect().top;

    // Jarak HUD ke papan TIDAK berubah oleh gulir, jadi selisih ini bisa dipakai
    // untuk memprediksi posisi papan setelah digulir tanpa bergantung pada sisa
    // gulir halaman. Menghitung lewat sisa gulir gagal: tinggi dokumen baru
    // bertambah setelah papan membesar, jadi urutannya melingkar.
    const chromeAboveBoard = surfaceTop - hudTop;
    const boardTop = assumeScrolled && !inFullscreen ? headerHeight + chromeAboveBoard : surfaceTop;

    let below = 24;
    const foot = document.querySelector('[data-board-foot]');
    if (foot) below += foot.getBoundingClientRect().height + 12;

    const room = gameViewportHeight() - boardTop - below;

    return { width, height: room };
  }

  /**
   * Hitung ulang ukuran lapangan.
   *
   * `assumeScrolled` diteruskan ke `availableSize`; default-nya mengikuti
   * keadaan halaman sekarang, jadi pemanggil yang tidak peduli (resize, rotasi,
   * fullscreen) tetap benar tanpa harus memikirkannya.
   */
  function relayout(assumeScrolled = true): void {
    if (destroyed) return;

    const size = availableSize(assumeScrolled);
    const { width, height } = renderer.layout(size.width, size.height);

    // Rail disejajarkan dengan lebar lapangan, bukan lebar kolom: kalau lapangan
    // lebih sempit (batas rasio), bar yang lebih lebar akan terlihat meleset.
    if (rail) {
      rail.style.maxWidth = `${width}px`;
      rail.style.marginInline = 'auto';
    }

    game.resize(width, height);
    game.prepare();
    lastWidth = size.width;

    drawNow();
    syncRail();
    emitStats();
    emitStatus();
  }

  function scheduleRelayout(delay = 80): void {
    if (pendingRelayout) window.clearTimeout(pendingRelayout);
    pendingRelayout = window.setTimeout(() => {
      pendingRelayout = 0;
      relayout();
    }, delay);
  }

  /**
   * Gulir HUD tepat di bawah header sebelum bermain.
   *
   * Judul halaman tidak dibutuhkan saat bermain, dan menggesernya keluar layar
   * membuat HUD, rail, dan lapangan muat bersamaan. Ini berlaku di semua ukuran
   * layar, bukan hanya HP: tanpa gulir ini, paddle Breakout di 89,5% tinggi
   * lapangan jatuh di bawah lipatan pada layar 900 px.
   */
  function ensureVisible(): void {
    if (document.fullscreenElement) return;

    const hud = document.querySelector<HTMLElement>('[data-game-hud]');
    const anchor = hud ?? host;
    const rect = anchor.getBoundingClientRect();
    const header = document.querySelector<HTMLElement>('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;

    // Ukuran dihitung dulu, baru digulir: papan yang lebih besar menambah tinggi
    // dokumen, dan tanpa itu gulirannya bisa mentok sebelum HUD mencapai header.
    relayout(true);

    const delta = rect.top - headerHeight;
    if (delta > 0) {
      window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: 'auto' });
    }
  }

  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (Math.abs(column.clientWidth - lastWidth) < 1) return;
          scheduleRelayout(0);
        })
      : null;
  observer?.observe(column);

  /* ---------------- Input ---------------- */

  function pointerToFieldX(clientX: number): number {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return game.state.fieldW / 2;
    return ((clientX - rect.left) / rect.width) * game.state.fieldW;
  }

  function canSteer(): boolean {
    const phase = game.state.phase;
    return phase === 'playing' || phase === 'ready';
  }

  function onPointerMove(event: PointerEvent): void {
    if (!canSteer()) return;
    game.setPaddleTarget(pointerToFieldX(event.clientX));
  }

  function launchBall() {
    const first = game.state.events.length;
    if (game.launch()) handleEvents(game.state.events.slice(first));
  }

  function onPointerDown(event: PointerEvent): void {
    audio.wake();
    if (!canSteer()) return;
    game.setPaddleTarget(pointerToFieldX(event.clientX));
    if (game.state.phase === 'ready') launchBall();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;

    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      event.preventDefault();
      held.left = true;
      return;
    }
    if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      event.preventDefault();
      held.right = true;
      return;
    }
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (game.state.phase === 'ready') {
        audio.wake();
        launchBall();
      }
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      column.querySelector<HTMLButtonElement>('[data-game-restart]')?.click();
      return;
    }
    if (key === 'm' || key === 'M') {
      event.preventDefault();
      setMuted(!muted);
    }
  }

  function onKeyUp(event: KeyboardEvent): void {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') held.left = false;
    if (key === 'ArrowRight' || key === 'd' || key === 'D') held.right = false;
  }

  function onBlur(): void {
    held.left = false;
    held.right = false;
  }

  function onResize(): void {
    scheduleRelayout(60);
  }

  function onOrientation(): void {
    scheduleRelayout(150);
  }

  function onFullscreen(): void {
    scheduleRelayout(60);
  }

  /* ---------------- Kontrol ronde ---------------- */

  function resetEmitCache(): void {
    lastScore = -1;
    lastLevel = '';
    lastSecond = -1;
    lastLives = -1;
    chipSignature = '';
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

  /** Kembali ke awal ronde (level 1, skor 0) tanpa langsung bermain. */
  function resetRound(): void {
    loop.stop();
    game.reset();
    overReported = false;
    renderer.clearParticles();
    resetEmitCache();
    emitStats();
    emitStatus();
    syncRail();
    drawNow();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrientation);
  document.addEventListener('fullscreenchange', onFullscreen);
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });

  // Muat pertama: halaman belum digulir, jadi lapangan dihitung untuk posisi
  // sekarang supaya tombol Main di overlay terlihat tanpa perlu menggulir.
  relayout();
  hooks.onMuted?.(muted);
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.ready.then(() => relayout());
  }

  return {
    start() {
      // Ukuran lapangan disiapkan lebih dulu: `ensureVisible` bisa menggulir dan
      // mengubah ukuran, dan kalau itu terjadi setelah ronde dimulai, bola bisa
      // melompat karena posisinya di-skala ulang di tengah jalan.
      ensureVisible();
      audio.wake();
      audio.sfx.start();
      game.start();
      overReported = false;
      renderer.clearParticles();
      resetEmitCache();
      emitStats();
      emitStatus();
      syncRail();
      drawNow();
      hooks.onLevelStart?.(0);
      loop.start();
    },
    pause() {
      pauseGame();
    },
    resume() {
      resumeGame();
    },
    reset() {
      resetRound();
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
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      document.removeEventListener('fullscreenchange', onFullscreen);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      if (pendingRelayout) window.clearTimeout(pendingRelayout);
      renderer.destroy();
    },
    status() {
      return status;
    },
  };
}
