/**
 * Test teks overlay dan banner Breakout.
 *
 * Ini sengaja dipisah dari test mesin: "tamat" hanya terjadi setelah kelima
 * level bersih, keadaan yang tidak praktis dipicu ulang di browser setiap kali
 * memverifikasi. Dengan fungsi murni, kedua cabang hasil ronde bisa diuji.
 */

import { describe, expect, it } from 'vitest';
import { levelBannerText, resultOverlay } from '../src/games/breakout/overlay';

const names = ['Teras', 'Celah', 'Gantung', 'Lengkung', 'Jantung Lumut'];

const strings = {
  lostTitle: 'Sesi selesai',
  wonTitle: 'Tamat',
  wonBody: 'Kelima level bersih.',
  lostBody: 'Nyawa habis di level {level} · {name}.',
};

describe('resultOverlay', () => {
  it('memakai judul dan isi tamat saat kelima level bersih', () => {
    const out = resultOverlay('won', '5/5', names, strings);
    expect(out.title).toBe('Tamat');
    expect(out.body).toBe('Kelima level bersih.');
  });

  it('menyebut level dan nama level yang benar saat kalah', () => {
    const out = resultOverlay('lost', '3/5', names, strings);
    expect(out.title).toBe('Sesi selesai');
    expect(out.body).toBe('Nyawa habis di level 3 · Gantung.');
  });

  it('memakai level pertama saat kalah di awal', () => {
    const out = resultOverlay('lost', '1/5', names, strings);
    expect(out.body).toBe('Nyawa habis di level 1 · Teras.');
  });

  it('tidak membiarkan placeholder tersisa', () => {
    const out = resultOverlay('lost', '2/5', names, strings);
    expect(out.body).not.toContain('{level}');
    expect(out.body).not.toContain('{name}');
  });

  it('aman untuk label level yang rusak', () => {
    const out = resultOverlay('lost', 'bukan angka', names, strings);
    expect(out.body).toBe('Nyawa habis di level 1 · Teras.');
  });

  it('menjepit label level di luar jangkauan', () => {
    expect(resultOverlay('lost', '99/5', names, strings).body).toBe(
      'Nyawa habis di level 5 · Jantung Lumut.',
    );
    expect(resultOverlay('lost', '0/5', names, strings).body).toBe(
      'Nyawa habis di level 1 · Teras.',
    );
  });
});

describe('levelBannerText', () => {
  it('mengisi nomor dan nama level', () => {
    expect(levelBannerText('LEVEL {level} / {name}', 1, names)).toBe('LEVEL 2 / Celah');
  });

  it('mengisi level pertama dan terakhir', () => {
    expect(levelBannerText('LEVEL {level} / {name}', 0, names)).toBe('LEVEL 1 / Teras');
    expect(levelBannerText('LEVEL {level} / {name}', 4, names)).toBe('LEVEL 5 / Jantung Lumut');
  });

  it('aman bila nama level tidak tersedia', () => {
    expect(levelBannerText('LEVEL {level} / {name}', 9, names)).toBe('LEVEL 10 / ');
  });
});
