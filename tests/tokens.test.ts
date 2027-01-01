import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const designMd = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
const tokensCss = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const typographyCss = readFileSync(new URL('../src/styles/typography.css', import.meta.url), 'utf8');

interface DesignFrontmatter {
  colors: Record<string, string>;
  rounded: Record<string, string>;
  spacing: Record<string, string>;
  typography: Record<
    string,
    { fontFamily: string; fontSize: string; lineHeight: string | number; fontWeight: string | number; letterSpacing: string }
  >;
}

const frontmatterRaw = designMd.split('---')[1] ?? '';
const fm = parseYaml(frontmatterRaw) as DesignFrontmatter;

/** Tabel `## Themes` di DESIGN.md: | Token | Light | */
function lightThemeTable(): Record<string, string> {
  const section = designMd.split('## Themes')[1] ?? '';
  const map: Record<string, string> = {};
  for (const line of section.split('\n')) {
    const match = line.match(/^\|\s*([a-z0-9-]+)\s*\|\s*`(#[0-9A-Fa-f]{6,8})`\s*\|/);
    if (match) map[match[1]] = match[2];
  }
  return map;
}

function lightBlock(): string {
  const match = tokensCss.match(/html\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/);
  return match?.[1] ?? '';
}

describe('tokens.css vs DESIGN.md (kontrak)', () => {
  it('distinguishes light controls and text against all three surfaces', () => {
    const palette = lightThemeTable();
    const luminance = (hex: string) => {
      const values = hex.match(/[\da-f]{2}/gi)!.map(v => parseInt(v, 16) / 255)
        .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
    };
    for (const surface of ['bg', 'raised', 'surface']) {
      for (const ink of ['border-strong', 'text-muted', 'accent-strong']) {
        const contrast = (luminance(palette[surface]) + .05) / (luminance(palette[ink]) + .05);
        expect(contrast, `${ink} on ${surface}`).toBeGreaterThanOrEqual(ink === 'border-strong' ? 3 : 4.5);
      }
    }
  });
  it('warna dark mengikuti frontmatter', () => {
    for (const [name, value] of Object.entries(fm.colors)) {
      if (name === 'primary') continue; // peran palet untuk ekspor, bukan var CSS
      expect(tokensCss, `--${name}`).toContain(`--${name}: ${value};`);
    }
  });

  it('warna light mengikuti tabel Themes', () => {
    const light = lightThemeTable();
    const block = lightBlock();
    expect(Object.keys(light).length).toBeGreaterThan(20);
    for (const [name, value] of Object.entries(light)) {
      expect(block, `light --${name}`).toContain(`--${name}: ${value};`);
    }
  });

  it('radius mengikuti frontmatter', () => {
    for (const [name, value] of Object.entries(fm.rounded)) {
      expect(tokensCss, `--radius-${name}`).toContain(`--radius-${name}: ${value};`);
    }
  });

  it('setiap warna/radius terpetakan di @theme inline (utility tersedia)', () => {
    const themeBlock = tokensCss.match(/@theme inline\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(themeBlock).toContain('--color-bg: var(--bg);');
    expect(themeBlock).toContain('--color-accent-ink: var(--accent-ink);');
    // Dipakai komponen sebagai `text-muted` dan `bg-muted`. Tanpa ini kelasnya kosong dan teks tampil putih.
    expect(themeBlock).toContain('--color-muted: var(--text-muted);');
    expect(themeBlock).toContain('--radius-card: 14px;');
    expect(themeBlock).toContain('--radius-card-featured: 20px;');
    expect(themeBlock).toContain('--radius-chip: 10px;');
  });
});

describe('typography.css vs DESIGN.md (11 peran)', () => {
  const roles = Object.entries(fm.typography);

  it('memuat 11 peran', () => {
    expect(roles.length).toBe(11);
  });

  for (const [role, spec] of roles) {
    it(`.t-${role} memakai nilai kontrak`, () => {
      const block = typographyCss.match(new RegExp(`\\.t-${role}\\s*\\{([\\s\\S]*?)\\}`))?.[1] ?? '';
      expect(block, `.t-${role} ada`).not.toBe('');
      expect(block).toContain(`font-size: ${spec.fontSize};`);
      expect(block).toContain(`font-weight: ${spec.fontWeight};`);
      // Normalisasi "0px" -> "0": nilai nol ditulis tanpa satuan di CSS.
      const spacing = String(spec.letterSpacing) === '0px' ? '0' : String(spec.letterSpacing);
      expect(block).toContain(`letter-spacing: ${spacing};`);
      expect(block).toContain(`line-height: ${spec.lineHeight};`);
      const family = spec.fontFamily === 'Bricolage Grotesque' ? 'var(--font-display)' : 'var(--font-body)';
      expect(block).toContain(`font-family: ${family};`);
    });
  }
});
