import type { MemoryState } from './engine';

export function describeCard(board: MemoryState, index: number) {
  const card = board.cards[index];
  return {
    row: Math.floor(index / board.cols) + 1,
    col: index % board.cols + 1,
    state: card.matched ? 'matched' : card.faceUp ? 'open' : 'hidden',
    symbol: card.matched || card.faceUp ? card.sym : '',
  };
}
