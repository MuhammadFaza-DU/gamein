import { describe, expect, it } from 'vitest';
import { retrievalModeKey } from '../src/lib/provenance-label';

describe('retrievalModeKey', () => {
  it('membedakan sumber live dari snapshot offline', () => {
    expect(retrievalModeKey({ retrievalMode: 'live' })).toBe('live');
    expect(retrievalModeKey({ retrievalMode: 'offline-snapshot' })).toBe('snapshot');
  });

  it('tidak mengarang status saat field tidak ada', () => {
    expect(retrievalModeKey({})).toBe('unknown');
    expect(retrievalModeKey({ retrievalMode: 'sesuatu' })).toBe('unknown');
  });
});
