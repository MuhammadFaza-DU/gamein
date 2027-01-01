import type { GameStatus } from './engine';

export function pauseAction(phase: GameStatus | 'error') {
  return phase === 'playing' ? 'pause' : phase === 'paused' ? 'resume' : null;
}

export function needsStageConfirm(opened: boolean, pairs: number, timed: boolean) {
  return opened || pairs > 0 || timed;
}
