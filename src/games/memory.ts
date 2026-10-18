import { createLoop, type GameController, type GameHooks, type GameStatus } from './engine';

export const MEMORY_PAIRS = 8;
export const MEMORY_MOVE_DELAY = 650;

/**
 * Skor Memory = max(0, 10000 - moves x 80 - detik x 20).
 * `moves` = jumlah percobaan pasangan.
 */
export function memoryScore(moves: number, seconds: number): number {
  const safeMoves = Math.max(0, Math.floor(moves));
  const safeSeconds = Math.max(0, Math.floor(seconds));
  return Math.max(0, 10000 - safeMoves * 80 - safeSeconds * 20);
}

export interface MemoryOptions {
  grid: HTMLElement;
  hooks?: GameHooks;
}

/**
 * Memory Match berbasis DOM: 4 x 4 kartu (8 pasang) dengan tombol asli,
 * jadi pencocokan bisa lewat klik/tap maupun Tab + Enter/Space.
 */
export function createMemory({ grid, hooks = {} }: MemoryOptions): GameController {
  const cards = Array.from(grid.querySelectorAll<HTMLButtonElement>('[data-memory-card]'));

  let status: GameStatus = 'ready';
  let moves = 0;
  let matched = 0;
  let elapsed = 0;
  let emittedSecond = 0;
  let revealed: number[] = [];
  let locked = false;
  let lockTimer: ReturnType<typeof setTimeout> | null = null;

  const loop = createLoop((dt) => {
    if (status !== 'playing') return;
    elapsed += dt;
    if (Math.floor(elapsed) !== emittedSecond) {
      emittedSecond = Math.floor(elapsed);
      hooks.onTime?.(emittedSecond);
      hooks.onScore?.(memoryScore(moves, elapsed));
    }
  });

  function setStatus(next: GameStatus): void {
    status = next;
    hooks.onStatus?.(next);
  }

  function emitStats(): void {
    hooks.onScore?.(memoryScore(moves, elapsed));
    hooks.onLevel?.(`${matched} / ${MEMORY_PAIRS}`);
  }

  function setCardState(index: number, state: 'hidden' | 'revealed' | 'matched'): void {
    const card = cards[index];
    if (!card) return;
    card.dataset.state = state;
    card.setAttribute('aria-pressed', state === 'hidden' ? 'false' : 'true');
  }

  function shuffle(): void {
    const order = cards.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    grid.append(...order.map((index) => cards[index]));
  }

  function clearTimers(): void {
    if (lockTimer !== null) {
      clearTimeout(lockTimer);
      lockTimer = null;
    }
    locked = false;
  }

  function flip(index: number): void {
    if (status !== 'playing' || locked) return;
    const card = cards[index];
    if (!card || card.dataset.state !== 'hidden') return;

    revealed.push(index);
    setCardState(index, 'revealed');

    if (revealed.length < 2) return;

    moves += 1;
    const first = revealed[0];
    const second = revealed[1];
    revealed = [];

    const cardA = cards[first];
    const cardB = cards[second];
    if (cardA && cardB && cardA.dataset.icon === cardB.dataset.icon) {
      setCardState(first, 'matched');
      setCardState(second, 'matched');
      cardA.disabled = true;
      cardB.disabled = true;
      matched += 1;
      emitStats();
      if (matched === MEMORY_PAIRS) {
        loop.stop();
        setStatus('over');
      }
      return;
    }

    hooks.onScore?.(memoryScore(moves, elapsed));
    locked = true;
    const pending = [first, second];
    lockTimer = setTimeout(() => {
      lockTimer = null;
      locked = false;
      pending.forEach((cardIndex) => {
        if (cards[cardIndex]?.dataset.state === 'revealed') setCardState(cardIndex, 'hidden');
      });
    }, MEMORY_MOVE_DELAY);
  }

  const onClick = (event: Event): void => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-memory-card]');
    if (!target) return;
    flip(cards.indexOf(target));
  };

  grid.addEventListener('click', onClick);

  function resetState(): void {
    clearTimers();
    revealed = [];
    moves = 0;
    matched = 0;
    elapsed = 0;
    emittedSecond = 0;
    cards.forEach((card, index) => {
      card.disabled = false;
      setCardState(index, 'hidden');
    });
    shuffle();
  }

  resetState();
  emitStats();
  hooks.onTime?.(0);

  return {
    start() {
      resetState();
      setStatus('playing');
      loop.start();
    },
    pause() {
      if (status !== 'playing') return;
      loop.stop();
      setStatus('paused');
    },
    resume() {
      if (status !== 'paused') return;
      setStatus('playing');
      loop.start();
    },
    reset() {
      loop.stop();
      resetState();
      setStatus('ready');
      emitStats();
      hooks.onTime?.(0);
    },
    destroy() {
      loop.stop();
      clearTimers();
      grid.removeEventListener('click', onClick);
    },
    status() {
      return status;
    },
  };
}
