/**
 * Utilitas bersama mini-game Arcade: loop requestAnimationFrame dengan delta
 * time, format waktu, storage gagal-aman, announcer aria-live, dan palet
 * canvas yang mengikuti tema aktif.
 *
 * Modul ini aman diimpor di Node (test): semua akses DOM terjadi di dalam
 * fungsi, bukan saat modul dimuat.
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Format detik menjadi mm:ss. Nilai tidak valid atau negatif menjadi 00:00. */
export function formatTime(totalSeconds: number): string {
  const safe =
    Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Baca localStorage tanpa pernah melempar (storage diblokir/rusak = null). */
export function safeStorageGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Tulis localStorage tanpa pernah melempar; true bila benar-benar tersimpan. */
export function safeStorageSet(key: string, value: string): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Nilai best tersimpan; 0 bila kosong, rusak, atau storage diblokir. */
export function readStoredBest(key: string): number {
  const raw = safeStorageGet(key);
  if (raw === null) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function saveBest(key: string, value: number): boolean {
  return safeStorageSet(key, String(Math.max(0, Math.floor(value))));
}

/** Perbarui teks pengumuman pada elemen aria-live (mis. status permainan). */
export function announce(element: Element | null, text: string): void {
  if (element) element.textContent = text;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** True bila target event adalah kontrol ketik (jangan bajak tombol game). */
export function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(el?.isContentEditable || el?.closest?.('dialog,[role="dialog"]') ||
    ['INPUT','TEXTAREA','SELECT','BUTTON','SUMMARY','A'].includes(el?.tagName ?? ''));
}

export function gameViewportHeight(): number {
  const nav = document.querySelector<HTMLElement>('[data-mobile-nav]');
  return innerHeight - (document.fullscreenElement ? 0 : nav?.offsetHeight ?? 0);
}

export interface LoopHandle {
  start(): void;
  stop(): void;
  readonly running: boolean;
}

/**
 * Loop berbasis requestAnimationFrame dengan delta time ter-clamp
 * (maks 50ms) supaya lonjakan frame tidak melompatkan simulasi.
 */
export function createLoop(step: (dtSeconds: number) => void): LoopHandle {
  let handle = 0;
  let last = 0;
  let running = false;

  const frame = (now: number) => {
    if (!running) return;
    const dt = last === 0 ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    if (running) handle = requestAnimationFrame(frame);
  };

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      handle = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (handle !== 0) cancelAnimationFrame(handle);
      handle = 0;
    },
    get running() {
      return running;
    },
  };
}

export interface GamePalette {
  bg: string;
  surface: string;
  raised: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  era1960: string;
  era1970: string;
  era1980: string;
  era1990: string;
}

const FALLBACK_PALETTE: GamePalette = {
  bg: '#0B100D',
  surface: '#111713',
  raised: '#18211B',
  border: '#243028',
  text: '#F3F6EF',
  textMuted: '#8E9C90',
  accent: '#C6F24E',
  accentSoft: '#1E2A12',
  accentInk: '#0B100D',
  era1960: '#E86A4A',
  era1970: '#9BC53D',
  era1980: '#4CC9D9',
  era1990: '#9B8AFB',
};

/** Warna token aktif dari CSS custom properties (dark/light mengikuti tema). */
export function readPalette(): GamePalette {
  if (typeof document === 'undefined') return FALLBACK_PALETTE;
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => {
    const value = styles.getPropertyValue(name).trim();
    return value.length > 0 ? value : fallback;
  };
  return {
    bg: read('--bg', FALLBACK_PALETTE.bg),
    surface: read('--surface', FALLBACK_PALETTE.surface),
    raised: read('--raised', FALLBACK_PALETTE.raised),
    border: read('--border', FALLBACK_PALETTE.border),
    text: read('--text', FALLBACK_PALETTE.text),
    textMuted: read('--text-muted', FALLBACK_PALETTE.textMuted),
    accent: read('--accent', FALLBACK_PALETTE.accent),
    accentSoft: read('--accent-soft', FALLBACK_PALETTE.accentSoft),
    accentInk: read('--accent-ink', FALLBACK_PALETTE.accentInk),
    era1960: read('--era-1960', FALLBACK_PALETTE.era1960),
    era1970: read('--era-1970', FALLBACK_PALETTE.era1970),
    era1980: read('--era-1980', FALLBACK_PALETTE.era1980),
    era1990: read('--era-1990', FALLBACK_PALETTE.era1990),
  };
}

/** Panggil ulang `onChange` setiap atribut data-theme pada <html> berubah. */
export function watchTheme(onChange: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

/** Ubah warna hex (#RRGGBB) menjadi rgba dengan alpha; nilai lain dikembalikan apa adanya. */
export function withAlpha(color: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return color;
  const value = Number.parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type GameStatus = 'ready' | 'playing' | 'paused' | 'over';

export interface GameHooks {
  onAction?: (event: 'left' | 'right' | 'up' | 'down' | 'launch') => void;
  onScore?: (score: number) => void;
  onLevel?: (label: string) => void;
  onTime?: (seconds: number) => void;
  onLives?: (lives: number) => void;
  onStatus?: (status: GameStatus) => void;
}

export interface GameController {
  start(): void;
  pause(): void;
  resume(): void;
  reset(): void;
  destroy(): void;
  status(): GameStatus;
}

/** Kontrol audio opsional untuk game yang punya suara. */
export interface MuteControl {
  setMuted(muted: boolean): void;
  isMuted(): boolean;
}
