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
import { createEngine, type Card, type MemoryEvent, type Phase } from './engine';
import { createRenderer } from './render';
import { describeCard } from './position';
import { STAGES, SYMBOLS, TIMED_STAGE, TIMER_MS, multiplierFor } from './rules';

const MUTE_KEY = 'gamein.memory.muted';
/** Papan terkunci selama kartu dibagikan; sama dengan mesin. */
const BANNER_MS = 1600;

import { needsStageConfirm } from '../controls';

export interface MemoryHooks extends GameHooks {
  confirmStage?: () => boolean;
  onMuted?: (muted: boolean) => void;
  /** Tahap baru dimulai (0-based). */
  onStageStart?: (stage: number) => void;
  /** Papan selesai; dipanggil sekali per ronde. */
  onResult?: (result: 'won' | 'lost', score: number) => void;
  /** Pesan singkat di atas papan: rantai, bonus, waktu habis. */
  onNotice?: (text: string, tone: 'ok' | 'warn') => void;
  /** Pasangan yang sudah ditemukan, untuk rail. */
  onPairs?: (found: number, total: number) => void;
  /** Sisa waktu timer tahap akhir dalam ms; null bila tahap ini tanpa timer. */
  onTimer?: (msLeft: number | null) => void;
}

export interface MemoryController extends GameController, MuteControl {
  restartStage(): void;
  relayout(): void;
}

export interface MemoryOptions {
  canvas: HTMLCanvasElement;
  hooks?: MemoryHooks;
}

function toStatus(phase: Phase): GameStatus {
  if (phase === 'idle') return 'ready';
  if (phase === 'paused') return 'paused';
  if (phase === 'won') return 'over';
  return 'playing';
}

/** Warna partikel dari wash simbol, supaya serpihan terasa dari kartunya. */
const SYM_COLOR: Record<string, string> = {
  sage: '#A8B98A',
  sageDeep: '#8CA075',
  olive: '#B0B184',
  ochre: '#D6B878',
  rust: '#C08A5E',
  rose: '#C9A099',
  moss: '#8CA075',
  bark: '#A08868',
  plum: '#A8868E',
};

const ACCENT_BY_SYMBOL = new Map(SYMBOLS.map((s) => [s.id, s.accent]));

/**
 * Memory di atas Canvas 2D: 8 tahap, 24 ilustrasi botani, dan mekanik Jejak
 * Ingatan. Mesinnya murni (`engine.ts`); modul ini menyambungkannya ke DOM,
 * loop, rail, dan kontrak `GameController`.
 */
export function createMemory({ canvas, hooks = {} }: MemoryOptions): MemoryController {
  const game = createEngine();
  const renderer = createRenderer(canvas);
  const audio = createAudio();

  const host =
    canvas.closest<HTMLElement>('[data-board-surface]') ?? canvas.parentElement ?? canvas;
  const column = canvas.closest<HTMLElement>('[data-game-root]') ?? host;

  let muted = safeStorageGet(MUTE_KEY) === '1';
  audio.setMuted(muted);

  let status: GameStatus = 'ready';
  let lastScore = -1;
  let lastStage = -1;
  let lastPairs = -1;
  let lastTimer: number | null = -2;
  let lastTickSecond = -1;
  let lastWidth = -1;
  let lastCols = 0;
  let lastRows = 0;
  let pendingRelayout = 0;
  let destroyed = false;
  let resultReported = false;
  let cursor = 0;
  const live=column.querySelector<HTMLElement>('[data-card-position]');
  const symbols:Record<string,string>=JSON.parse(live?.dataset.symbols ?? '{}');
  let lastPosition='';

  function drawNow(): void {
    const s=game.state;
    renderer.draw(s,cursor);
    if(!live || !['playing','locked'].includes(s.phase) || !s.cards[cursor]) return;
    const card=s.cards[cursor];
    const key=`${s.stage}:${s.cols}:${cursor}:${card.faceUp}:${card.matched}`;
    if(key===lastPosition)return;
    lastPosition=key;
    const {row,col,state,symbol}=describeCard(s,cursor);
    live.textContent=(live.dataset.cardPosition ?? '').replace('{row}',String(row)).replace('{col}',String(col))
      .replace('{state}',live.dataset[state] ?? '').replace('{symbol}',symbols[symbol] ?? '');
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

    if (s.stage !== lastStage) {
      lastStage = s.stage;
      hooks.onLevel?.(`${Math.min(s.stage + 1, STAGES.length)}/${STAGES.length}`);
    }

    if (s.pairsFound !== lastPairs) {
      lastPairs = s.pairsFound;
      hooks.onPairs?.(s.pairsFound, s.pairs);
    }

    const timer = s.timed ? Math.max(0, s.timeLeft) : null;
    if (timer !== lastTimer) {
      lastTimer = timer;
      hooks.onTimer?.(timer);
    }
  }

  /* ---------------- Layout ---------------- */

  /**
   * Ruang untuk papan.
   *
   * `assumeScrolled` sama artinya dengan versi Breakout: saat halaman baru
   * dimuat, papan dihitung untuk posisi sekarang supaya tombol Main di overlay
   * tidak terdorong ke bawah lipatan. Setelah ronde dimulai, `ensureVisible`
   * sudah menggulir dan papan boleh memakai ruang tambahan itu.
   */
  function availableSize(assumeScrolled: boolean): { width: number; height: number } {
    const width = Math.max(240, column.clientWidth);
    const inFullscreen = Boolean(document.fullscreenElement);

    const hud = document.querySelector<HTMLElement>('[data-game-hud]');
    const header = document.querySelector<HTMLElement>('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const hudTop = hud ? hud.getBoundingClientRect().top : host.getBoundingClientRect().top;
    const surfaceTop = host.getBoundingClientRect().top;

    // Jarak HUD ke papan tidak berubah oleh gulir, jadi selisih ini bisa dipakai
    // untuk memprediksi posisi papan setelah digulir tanpa bergantung pada sisa
    // gulir halaman (yang melingkar karena tinggi dokumen ikut berubah).
    const chromeAboveBoard = surfaceTop - hudTop;
    const boardTop = assumeScrolled && !inFullscreen ? headerHeight + chromeAboveBoard : surfaceTop;

    let below = 24;
    const foot = document.querySelector('[data-board-foot]');
    if (foot) below += foot.getBoundingClientRect().height + 12;

    return { width, height: gameViewportHeight() - boardTop - below };
  }

  function relayout(assumeScrolled = true): void {
    if (destroyed) return;

    const size = availableSize(assumeScrolled);
    const s = game.state;

    game.setPortrait(window.innerHeight > window.innerWidth);
    game.setViewport(size.width, size.height);

    // Bentuk grid dipilih ulang dari ruang nyata. Saat ronde belum berjalan,
    // papan dibangun ulang supaya kartu tidak tampil kecil di balik overlay.
    if (s.phase === 'idle') {
      game.buildStage(s.stage || 0, 12345);
      s.phase = 'idle';
      s.cards.forEach((card) => {
        card.faceUp = false;
      });
    } else {
      game.relayout();
    }

    const { width } = renderer.layout(size.width, size.height, s.cols, s.rows);

    // Kanvas dipeluk ke papan. Tanpa ini, di layar lebar kanvas memakai lebar
    // kolom penuh sementara papannya hanya selebar 4 kartu, sehingga separuh
    // meja kosong dan papan terlihat kecil. Satu pass kedua dengan lebar papan
    // + margin cukup: papan sudah dibatasi tinggi, jadi tidak akan berubah lagi.
    const board = renderer.boardSize;
    let canvasWidth = width;
    if (board.w > 0 && width > board.w + 32) {
      canvasWidth = renderer.layout(board.w + 32, size.height, s.cols, s.rows).width;
    }

    lastWidth = size.width;
    lastCols = s.cols;
    lastRows = s.rows;

    // Papan disejajarkan dengan lebar kanvas, bukan lebar kolom.
    if (host) host.style.maxWidth = `${canvasWidth}px`;

    drawNow();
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

  /** Gulir HUD tepat di bawah header sebelum bermain (sama seperti game lain). */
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

  function cardAt(clientX: number, clientY: number): number {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return -1;

    // Ukuran lapangan disimpan renderer, bukan di state mesin.
    const size = renderer.size;
    if (!size.w || !size.h) return -1;

    const x = ((clientX - rect.left) / rect.width) * size.w;
    const y = ((clientY - rect.top) / rect.height) * size.h;
    return renderer.hitTest(x, y);
  }

  function tryFlip(index: number): void {
    if (!game.canFlip(index)) return;
    audio.sfx.flip();
    const firstEvent=game.state.events.length;
    game.flip(index);
    handleEvents(game.state.events.slice(firstEvent));
  }

  function onPointerDown(event: PointerEvent): void {
    audio.wake();
    const phase = game.state.phase;
    if (phase === 'idle' || phase === 'won' || phase === 'paused') return;
    const index = cardAt(event.clientX, event.clientY);
    if (index >= 0) {
      cursor=index;
      tryFlip(index);
    }
  }

  function moveCursor(dx: number, dy: number): void {
    const s = game.state;
    if (!s.cols) return;
    const c = cursor % s.cols;
    const r = Math.floor(cursor / s.cols);
    const nc = Math.max(0, Math.min(s.cols - 1, c + dx));
    const nr = Math.max(0, Math.min(s.rows - 1, r + dy));
    cursor = nr * s.cols + nc;
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key;
    const phase = game.state.phase;

    if (key === 'ArrowLeft') {
      event.preventDefault();
      moveCursor(-1, 0);
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      moveCursor(1, 0);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      moveCursor(0, -1);
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      moveCursor(0, 1);
      return;
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (phase === 'idle' || phase === 'won') {
        startRound();
        return;
      }
      if (phase === 'paused') {
        resumeGame();
        return;
      }
      tryFlip(cursor);
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      if (!event.repeat) restartStage();
      return;
    }
    if (key === 'm' || key === 'M') {
      event.preventDefault();
      setMuted(!muted);
    }
  }

  function onBlur(): void {
    /* tidak ada tombol yang ditahan; tidak ada yang perlu dilepas */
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

  /* ---------------- Event → audio, partikel, notice ---------------- */

  function cardCenter(index: number): { x: number; y: number } | null {
    return renderer.cardCenter(index);
  }

  function burstOn(index: number, color: string, count: number, spread: number): void {
    const point = cardCenter(index);
    if (point) renderer.burstAt(point.x, point.y, color, count, spread);
  }

  function handleEvents(events: MemoryEvent[]): void {
    for (const event of events) {
      switch (event.type) {
        case 'stageStart':
          cursor=0;
          lastPosition='';
          // Tahap baru berarti bentuk grid baru: hitung ulang di frame yang sama
          // supaya tidak ada satu frame yang menggambar papan baru dengan
          // geometri lama (kartu meleset dan terpotong).
          relayout();
          hooks.onStageStart?.(event.stage);
          break;

        case 'pair': {
          audio.sfx.match(event.streak);
          const accent = ACCENT_BY_SYMBOL.get(event.sym) ?? 'sage';
          const color = SYM_COLOR[accent] ?? '#C6F24E';
          burstOn(event.a, color, 9, 1);
          burstOn(event.b, color, 9, 1);
          if (event.mult >= 2) {
            hooks.onNotice?.((column.dataset.streak ?? '').replace('{multi}',event.mult.toFixed(1)).replace('{gain}',String(event.gain)), 'ok');
          }
          break;
        }

        case 'wrong':
          audio.sfx.wrong();
          burstOn(event.a, '#8E7F63', 5, 0.6);
          burstOn(event.b, '#8E7F63', 5, 0.6);
          break;

        case 'stageClear':
          audio.sfx.stageClear();
          renderer.clearParticles();
          hooks.onNotice?.(
            (column.dataset[event.perfect?'perfect':'clear'] ?? '').replace('{bonus}',String(event.bonus)),
            'ok',
          );
          break;

        case 'timeout':
          audio.sfx.timeout();
          renderer.clearParticles();
          hooks.onNotice?.(column.dataset.timeout ?? '', 'warn');
          break;

        case 'won':
          audio.sfx.won();
          if (!resultReported) {
            resultReported = true;
            hooks.onResult?.('won', game.state.score);
          }
          break;

        default:
          break;
      }
    }
  }

  /* ---------------- Loop ---------------- */

  function step(dtSeconds: number): void {
    const dtMs = dtSeconds * 1000;
    const s = game.state;

    // Papan berganti ukuran saat tahap naik; susul dengan relayout.
    if (s.phase !== 'paused' && (s.cols !== lastCols || s.rows !== lastRows)) {
      relayout();
    }

    handleEvents(game.update(dtMs));

    // Ketukan peringatan pada 30 detik terakhir tahap bertimer.
    if (s.timed && s.timeLeft > 0 && s.timeLeft < 30000) {
      const second = Math.ceil(s.timeLeft / 1000);
      if (second !== lastTickSecond) {
        lastTickSecond = second;
        audio.sfx.tick();
      }
    }

    renderer.updateParticles(dtSeconds);
    drawNow();
    emitStats();
    emitStatus();

    // Fase akhir tidak butuh frame lagi: semuanya statis.
    if (s.phase === 'won') loop.stop();
  }

  const loop = createLoop(step);

  /* ---------------- Kontrol ronde ---------------- */

  function resetEmitCache(): void {
    lastScore = -1;
    lastStage = -1;
    lastPairs = -1;
    lastTimer = -2;
    lastTickSecond = -1;
  }

  function setMuted(next: boolean): void {
    muted = next;
    audio.setMuted(next);
    safeStorageSet(MUTE_KEY, next ? '1' : '0');
    hooks.onMuted?.(next);
    if (!next) audio.wake();
  }

  function startRound(): void {
    ensureVisible();
    audio.wake();
    audio.sfx.start();
    game.start();
    resultReported = false;
    cursor = 0;
    renderer.clearParticles();
    resetEmitCache();
    relayout();
    emitStats();
    emitStatus();
    hooks.onStageStart?.(0);
    loop.start();
  }

  function restartStage(): void {
    const {phase, flips, pairsFound, timed} = game.state;
    if (phase === 'idle' || phase === 'won') {
      startRound();
      return;
    }
    if (needsStageConfirm(flips > 0, pairsFound, timed) && hooks.confirmStage) {
      if (phase !== 'paused') pauseGame();
      if (!hooks.confirmStage()) return;
    }
    loop.stop();
    game.restartStage();
    cursor=0;
    lastPosition='';
    renderer.clearParticles();
    resetEmitCache();
    relayout();
    emitStats();
    emitStatus();
    loop.start();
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

  function resetRound(): void {
    loop.stop();
    game.state.score = 0;
    game.state.stage = 0;
    game.buildStage(0, 12345);
    game.state.phase = 'idle';
    game.state.cards.forEach((card: Card) => {
      card.faceUp = false;
    });
    resultReported = false;
    cursor = 0;
    renderer.clearParticles();
    resetEmitCache();
    relayout();
    emitStats();
    emitStatus();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', onBlur);  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrientation);
  document.addEventListener('fullscreenchange', onFullscreen);
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });

  // Muat pertama: halaman belum digulir, jadi papan dihitung untuk posisi
  // sekarang supaya tombol Main di overlay terlihat tanpa perlu menggulir.
  relayout();
  hooks.onMuted?.(muted);
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.ready.then(() => relayout());
  }

  return {
    restartStage,
    start() {
      startRound();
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
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      document.removeEventListener('fullscreenchange', onFullscreen);
      canvas.removeEventListener('pointerdown', onPointerDown);
      if (pendingRelayout) window.clearTimeout(pendingRelayout);
      renderer.destroy();
    },
    status() {
      return status;
    },
  };
}

/** Diekspor untuk test: jumlah tahap, timer, dan pengali. */
export const MEMORY_STAGES = STAGES.length;
export const MEMORY_TIMED_STAGE = TIMED_STAGE;
export const MEMORY_TIMER_MS = TIMER_MS;
export { multiplierFor, BANNER_MS };
