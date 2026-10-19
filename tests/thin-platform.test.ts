import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('thin platform policy', () => {
  it('ambang ditetapkan 2 record', () => {
    const games = JSON.parse(fs.readFileSync('data/games.json', 'utf8'));
    const counts = new Map<string, number>();
    for (const game of games) {
      for (const platform of game.platforms ?? []) {
        counts.set(platform, (counts.get(platform) ?? 0) + 1);
      }
    }
    const thin = [...counts.values()].filter((count) => count <= 2).length;
    expect(counts.size).toBe(224);
    expect(thin).toBe(125);
  });
});
