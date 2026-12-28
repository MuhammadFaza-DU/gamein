import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const design = read('DESIGN.md').split('## Motion')[1].split("## Do's")[0];
const tokens = read('src/styles/tokens.css');
const explorer = read('src/components/eve/EraExplorer.astro');
const global = read('src/styles/global.css');

/** Isi semua blok `@media (prefers-reduced-motion: no-preference)`. */
function motionBlocks(css: string): string {
  return css
    .split(/@media[^{]*prefers-reduced-motion:\s*no-preference\)[^{]*\{/)
    .slice(1)
    .map((rest) => {
      let depth = 1;
      let end = 0;
      while (depth > 0 && end < rest.length) {
        if (rest[end] === '{') depth++;
        if (rest[end] === '}') depth--;
        end++;
      }
      return rest.slice(0, end);
    })
    .join('\n');
}

describe('kontrak gerak', () => {
  const durations = [...design.matchAll(/^\| ([a-z-]+) \| (\d+)ms \|/gm)];
  const easings = [...design.matchAll(/^- [^:\n]+ `--(ease-[a-z]+)`: `(cubic-bezier\([^`]+\))`/gm)];

  it('mencatat durasi dan easing adegan', () => {
    expect(durations.map(([, name]) => name)).toEqual(['fast', 'base', 'slow', 'hero', 'scene', 'scene-exit']);
    expect(easings.map(([, name]) => name)).toEqual(['ease-out', 'ease-in', 'ease-glide', 'ease-settle']);
  });

  it('memakai nilai yang sama di tokens.css', () => {
    for (const [, name, value] of durations) expect(tokens).toContain(`--duration-${name}: ${value}ms;`);
    for (const [, name, value] of easings) expect(tokens).toContain(`--${name}: ${value};`);
  });

  it('menempatkan gerak adegan dan halaman di balik preferensi gerak', () => {
    for (const css of [explorer, global]) {
      const moving = motionBlocks(css);
      for (const rule of ['--duration-scene', '@starting-style', '::view-transition']) {
        expect(css.split(rule).length, rule).toBe(moving.split(rule).length);
      }
      expect(moving).toContain('@starting-style');
    }
  });
});

describe('perpindahan halaman', () => {
  it('memberi izin transisi di dalam head, sebelum berkas CSS tiba', () => {
    const head = read('src/layouts/BaseLayout.astro').split('<head>')[1].split('</head>')[0];
    expect(head).toMatch(/<style is:inline>@media \(prefers-reduced-motion: no-preference\) \{ @view-transition \{ navigation: auto; \} \}<\/style>/);
    expect(global).not.toContain('@view-transition');
  });
});

describe('kontrol dan daftar', () => {
  const catalog = read('src/components/catalog/CatalogView.astro');
  const filter = read('src/components/catalog/FilterPanel.astro');
  const drawer = read('src/components/chrome/MobileDrawer.astro');
  const helper = read('src/lib/motion.ts');

  it('melipat grup filter tanpa menghilangkannya seketika', () => {
    expect(filter.match(/class="lipat" data-group-body=/g)).toHaveLength(5);
    expect(catalog).not.toMatch(/data-group-body[^\n]*classList/);
  });

  it('membuka dan menutup dialog dengan gerak yang bisa dibalik', () => {
    expect(motionBlocks(global)).toMatch(/dialog \{transition:[^}]*display[^}]*allow-discrete/);
    expect(motionBlocks(filter)).toContain('@starting-style {dialog[open]');
  });

  it('menggeser kartu lama dan memakai ulang gambarnya', () => {
    expect(catalog).toContain('reflow(listItems, listKey, showState)');
    expect(catalog).toContain('replaceWith(kept)');
  });

  it('memakai kurva halus saat menutup, bukan percepatan', () => {
    for (const css of [drawer, global, filter]) expect(css).not.toContain('--ease-in)');
  });

  it('menghormati gerak minimal di setiap fungsi bersama', () => {
    expect(helper.match(/^export function/gm)).toHaveLength(3);
    expect(helper.match(/if \(calm\.matches/g)).toHaveLength(3);
  });
});

describe('penjelajah era', () => {
  it('membedakan arah era yang sudah lewat dan yang akan datang', () => {
    const past = explorer.match(/\[data-side=past\]\s*\{([^}]*)\}/)?.[1] ?? '';
    const future = explorer.match(/\[data-side=future\]\s*\{([^}]*)\}/)?.[1] ?? '';
    for (const name of ['--dx', '--dy', '--away']) {
      const value = (block: string) => Number.parseFloat(block.match(new RegExp(`${name}:(-?[\\d.]+)%`))?.[1] ?? 'NaN');
      expect(value(past), name).toBeLessThan(0);
      expect(value(future), name).toBe(-value(past));
    }
  });

  it('menyediakan tahun utuh bagi pembaca layar', () => {
    expect(explorer).toContain('<span class="sr-only">{game.year}</span>');
    expect(explorer).toMatch(/class="digits" aria-hidden="true"/);
  });
});
