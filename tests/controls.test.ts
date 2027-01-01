import {it,expect} from 'vitest';
import {pauseAction, needsStageConfirm} from '../src/games/controls';

it('pauseAction follows the playable phase', () => {
  for (const phase of ['ready','over','error'] as const) expect(pauseAction(phase)).toBeNull();
  expect(pauseAction('playing')).toBe('pause');
  expect(pauseAction('paused')).toBe('resume');
});
it('needsStageConfirm guards the first card, matches and timed attempts', () => {
  expect(needsStageConfirm(true,0,false)).toBe(true);
  expect(needsStageConfirm(false,1,false)).toBe(true);
  expect(needsStageConfirm(false,0,true)).toBe(true);
  expect(needsStageConfirm(false,0,false)).toBe(false);
});
