import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('mascot source', () => {
  it('tidak punya defs atau id yang bisa bentrok saat diduplikasi', () => {
    const svg = fs.readFileSync('src/assets/brand/mascot-head.svg', 'utf8');
    expect(svg).not.toContain('<defs');
    expect(svg).not.toContain('id=');
  });
});
