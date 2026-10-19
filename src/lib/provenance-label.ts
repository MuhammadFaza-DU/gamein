import type { SourceRef } from './catalog';

export type RetrievalModeKey = 'live' | 'snapshot' | 'unknown';

/**
 * Map a source's `retrievalMode` to the label the page renders.
 *
 * The old page stamped "offline snapshot" on every source, including ones that
 * were fetched live in the same run.  A provenance line that is wrong is worse
 * than no line, so the label now follows the record.
 */
export function retrievalModeKey(source: Pick<SourceRef, 'retrievalMode'>): RetrievalModeKey {
  if (source.retrievalMode === 'live') return 'live';
  if (source.retrievalMode === 'offline-snapshot') return 'snapshot';
  return 'unknown';
}
