# Fase A — 4 Perbaikan Build-Time Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menurunkan payload dan latensi katalog pada skala Catalog v1 (1.496 record) tanpa menambah database atau backend.

**Architecture:** Halaman katalog dan koleksi dirender sebagai halaman statis berisi 20 kartu per halaman (`/halaman/N/`), sehingga tanpa JavaScript pun tetap bisa dijelajahi. Data lengkap untuk filter dipindah dari inline di setiap halaman ke satu file `catalog-index.json` yang diambil hanya di halaman katalog. Search overlay memakai `search-index.json` yang diambil saat pertama dibuka. Maskot SVG dirender sekali sebagai `<symbol>` lalu dipakai lewat `<use>`. Halaman koleksi platform dengan ≤2 record diberi `noindex`.

**Tech Stack:** Astro 5 (static output), TypeScript strict, Tailwind v4, Vitest, Playwright (verifikasi).

**Spec:** `research/reports/evidence-gate-database-backend.md` §8 (empat perbaikan) + keputusan user 2026-10-19.

## Global Constraints

- Batas biaya **Rp0 mutlak**. Tidak ada layanan berbayar.
- Semua file hasil kerja berada di dalam root project. Scratch di `.cache/`.
- Jangan commit/tag tanpa persetujuan user.
- `data/games.json` **read-only**. Fase ini tidak mengubah data.
- `src/content/baca` tidak disentuh.
- Angka target dari gate: p95 filter ≤ 5 ms pada 20 kartu, HTML per halaman ±90–130 KB, `dist` v1 turun dari 820,77 MB.
- Ukuran kartu per halaman: **20** (keputusan user).
- Mekanisme: **numbered pagination** (keputusan user).
- Platform ≤2 record: **tetap ada + `noindex`** (keputusan user).
- Bahasa UI: ID dan EN wajib, tanpa em dash/en dash di string UI.
- Aksesibilitas: pagination harus bisa dioperasikan keyboard dan punya label yang benar.

## Review Focus

- **Filter yang menghasilkan 0 hasil pada halaman > 1.** Pengguna di `/katalog/halaman/5/` lalu mengetik query yang hanya punya 2 hasil. Perilaku yang diharapkan: turun ke halaman 1 hasil filter, bukan halaman kosong. Test di Task 6.
- **Total halaman berubah saat filter aktif.** Pagination harus dihitung dari hasil filter, bukan dari total dataset. Test di Task 6.
- **Kartu hasil render klien harus identik dengan kartu hasil render server.** Kalau berbeda, dua halaman yang sama terlihat beda. Test di Task 2.
- **Maskot hilang di halaman yang memakai `MascotMark` tanpa `MascotSprite`.** Perilaku yang diharapkan: selalu ada tepat 1 `<symbol>` per halaman dan semua `<use>` merujuk padanya. Test di Task 3.
- **Halaman platform tipis tetap terindeks meski sudah `noindex`.** `noindex` harus muncul di HTML hasil build, bukan hanya di props. Test di Task 10.

---

### Task 1: Utilitas pagination murni

**Files:**
- Create: `src/lib/pagination.ts`
- Test: `tests/pagination.test.ts`

**Interfaces:**
- Consumes: tidak ada.
- Produces:
  - `PAGE_SIZE: number` = `20`
  - `pageCount(total: number): number`
  - `paginate<T>(items: T[], page: number, perPage?: number): { items: T[]; page: number; total: number; pages: number }`
  - `pageLinks(page: number, pages: number, max?: number): Array<number | 'gap'>`
  - `clampPage(page: number, pages: number): number`

- [ ] **Step 1: Tulis test yang gagal**

```ts
import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, clampPage, pageCount, pageLinks, paginate } from '../src/lib/pagination';

describe('pageCount', () => {
  it('membulatkan ke atas', () => {
    expect(pageCount(0)).toBe(0);
    expect(pageCount(1)).toBe(1);
    expect(pageCount(20)).toBe(1);
    expect(pageCount(21)).toBe(2);
    expect(pageCount(1496)).toBe(75);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 45 }, (_, i) => i);

  it('mengambil 20 item per halaman secara default', () => {
    expect(PAGE_SIZE).toBe(20);
    expect(paginate(items, 1).items).toHaveLength(20);
    expect(paginate(items, 1).items[0]).toBe(0);
    expect(paginate(items, 3).items).toHaveLength(5);
    expect(paginate(items, 3).items[0]).toBe(40);
  });

  it('menjepit nomor halaman di luar rentang', () => {
    expect(paginate(items, 0).page).toBe(1);
    expect(paginate(items, 99).page).toBe(3);
    expect(paginate([], 1)).toEqual({ items: [], page: 1, total: 0, pages: 0 });
  });

  it('melaporkan total dan jumlah halaman', () => {
    const result = paginate(items, 2);
    expect(result.total).toBe(45);
    expect(result.pages).toBe(3);
  });
});

describe('clampPage', () => {
  it('menjaga halaman dalam 1..pages', () => {
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(2, 3)).toBe(2);
    expect(clampPage(9, 3)).toBe(3);
    expect(clampPage(1, 0)).toBe(1);
  });
});

describe('pageLinks', () => {
  it('menampilkan semua halaman bila sedikit', () => {
    expect(pageLinks(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageLinks(3, 0)).toEqual([]);
  });

  it('memakai gap untuk daftar panjang', () => {
    const links = pageLinks(38, 75);
    expect(links[0]).toBe(1);
    expect(links[links.length - 1]).toBe(75);
    expect(links).toContain(38);
    expect(links).toContain('gap');
    expect(links.length).toBeLessThanOrEqual(9);
  });

  it('tidak menaruh gap di ujung', () => {
    const links = pageLinks(2, 75);
    expect(links[0]).toBe(1);
    expect(links[1]).not.toBe('gap');
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npx vitest run tests/pagination.test.ts`
Expected: FAIL karena modul belum ada.

- [ ] **Step 3: Implementasi `src/lib/pagination.ts`**

Aturan `pageLinks`: selalu sertakan halaman 1 dan terakhir, halaman aktif, satu tetangga di kiri dan kanan; sisipkan `'gap'` untuk lompatan > 1; maksimum 9 entri. `clampPage` mengembalikan 1 bila `pages === 0`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npx vitest run tests/pagination.test.ts`
Expected: PASS semua.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pagination.ts tests/pagination.test.ts
git commit -m "feat(pagination): pure pagination helpers with tests"
```

---

### Task 2: Satu sumber markup kartu untuk server dan klien

**Files:**
- Create: `src/lib/card-markup.ts`
- Modify: `src/components/cards/GameCard.astro`
- Modify: `src/components/cards/ProceduralCover.astro`
- Modify: `src/styles/global.css`
- Test: `tests/card-markup.test.ts`

**Interfaces:**
- Consumes: `variantFor` (`src/lib/covers.ts`), `eraTokenOf` (`src/lib/catalog.ts`).
- Produces:
  - `escapeHtml(value: string): string`
  - `proceduralCoverMarkup(slug: string, year: number, className?: string): string`
  - `gameCardMarkup(input: { game: CardGame; lang: 'id' | 'en'; image?: CardImage }): string`
  - `type CardGame = { slug: string; name: string; year: number; genres: string[] }`
  - `type CardImage = { src: string; width: number; height: number }`

- [ ] **Step 1: Tulis test yang gagal**

```ts
import { describe, expect, it } from 'vitest';
import { escapeHtml, gameCardMarkup, proceduralCoverMarkup } from '../src/lib/card-markup';

const game = { slug: 'galaga', name: 'Galaga', year: 1981, genres: ['Shooter'] };

describe('escapeHtml', () => {
  it('meng-escape karakter berbahaya', () => {
    expect(escapeHtml('a & b < c > d "e"')).toBe('a &amp; b &lt; c &gt; d &quot;e&quot;');
  });
});

describe('gameCardMarkup', () => {
  it('memuat href, judul, tahun, dan genre', () => {
    const html = gameCardMarkup({ game, lang: 'id' });
    expect(html).toContain('href="/id/katalog/galaga"');
    expect(html).toContain('>Galaga<');
    expect(html).toContain('>1981<');
    expect(html).toContain('>Shooter<');
  });

  it('memakai locale pada href', () => {
    expect(gameCardMarkup({ game, lang: 'en' })).toContain('href="/en/katalog/galaga"');
  });

  it('memakai gambar bila tersedia', () => {
    const html = gameCardMarkup({
      game,
      lang: 'id',
      image: { src: '/_astro/galaga.webp', width: 460, height: 300 },
    });
    expect(html).toContain('<img');
    expect(html).toContain('src="/_astro/galaga.webp"');
    expect(html).toContain('width="460"');
    expect(html).toContain('loading="lazy"');
  });

  it('memakai cover prosedural bila gambar tidak ada', () => {
    const html = gameCardMarkup({ game, lang: 'id' });
    expect(html).not.toContain('<img');
    expect(html).toContain('1981');
  });

  it('tidak menampilkan genre kosong', () => {
    const html = gameCardMarkup({ game: { ...game, genres: [] }, lang: 'id' });
    expect(html).not.toContain('h-0.5 w-0.5');
  });

  it('meng-escape nama game', () => {
    const html = gameCardMarkup({ game: { ...game, name: 'A & B' }, lang: 'id' });
    expect(html).toContain('A &amp; B');
    expect(html).not.toContain('A & B');
  });
});

describe('proceduralCoverMarkup', () => {
  it('deterministik untuk slug yang sama', () => {
    expect(proceduralCoverMarkup('snake', 1976)).toBe(proceduralCoverMarkup('snake', 1976));
  });

  it('memakai token era sesuai tahun', () => {
    expect(proceduralCoverMarkup('snake', 1976)).toContain('--era-1970');
  });

  it('meng-clamp tahun di luar rentang era', () => {
    expect(proceduralCoverMarkup('x', 1900)).toContain('--era-1950');
    expect(proceduralCoverMarkup('x', 2099)).toContain('--era-2020');
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npx vitest run tests/card-markup.test.ts`
Expected: FAIL modul belum ada.

- [ ] **Step 3: Implementasi `src/lib/card-markup.ts`**

Markup harus **identik** dengan `GameCard.astro` dan `ProceduralCover.astro` sekarang, dengan dua perubahan yang disengaja: gambar memakai satu `src` (tanpa `srcset`) dan atribut `data-astro-cid` tidak ada (itu artefak scoping). Kelas CSS dipertahankan persis. `escapeHtml` meng-escape `& < > " '`.

- [ ] **Step 4: Ubah komponen Astro memakai fungsi tersebut**

`GameCard.astro` memanggil `gameCardMarkup` dengan `image` opsional dan merender `<li>`/wrapper-nya sendiri. `ProceduralCover.astro` memanggil `proceduralCoverMarkup`. Pindahkan aturan hover `.game-card-art` dari `<style>` scoped ke `src/styles/global.css`.

- [ ] **Step 5: Jalankan test dan build**

Run: `npx vitest run tests/card-markup.test.ts && npm run check && npm run build`
Expected: test PASS, check 0 error, build sukses.

- [ ] **Step 6: Verifikasi kartu server = kartu klien**

Jalankan skrip yang mengambil satu kartu dari `dist/id/katalog/index.html`, mengambil HTML dari `gameCardMarkup` untuk game yang sama, lalu membandingkan setelah normalisasi spasi dan pembuangan `data-astro-cid`. Expected: identik.

- [ ] **Step 7: Commit**

```bash
git add src/lib/card-markup.ts src/components/cards src/styles/global.css tests/card-markup.test.ts
git commit -m "refactor(cards): single card markup source for server and client"
```

---

### Task 3: Dedupe maskot SVG

**Files:**
- Create: `src/components/chrome/MascotSprite.astro`
- Modify: `src/components/chrome/MascotMark.astro`
- Modify: `src/layouts/PublicLayout.astro`

**Interfaces:**
- Consumes: `src/assets/brand/mascot-head.svg?raw`.
- Produces: `<symbol id="gamein-mascot" viewBox="0 0 1272 1237">` tepat satu per halaman.

- [ ] **Step 1: Tulis pemeriksaan yang gagal**

Tambahkan ke `tests/card-markup.test.ts` (atau file baru `tests/mascot.test.ts`) pemeriksaan bahwa berkas `mascot-head.svg` tidak mengandung `<defs>` dan `id=` (prasyarat dedupe aman):

```ts
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('mascot source', () => {
  it('tidak punya defs atau id yang bisa bentrok saat diduplikasi', () => {
    const svg = fs.readFileSync('src/assets/brand/mascot-head.svg', 'utf8');
    expect(svg).not.toContain('<defs');
    expect(svg).not.toContain('id=');
  });
});
```

- [ ] **Step 2: Jalankan, pastikan lulus sebagai baseline**

Run: `npx vitest run tests/mascot.test.ts`
Expected: PASS (bukti prasyarat, bukan test yang gagal).

- [ ] **Step 3: Buat `MascotSprite.astro`**

Merender `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">` berisi `<symbol id="gamein-mascot" viewBox="0 0 1272 1237">` dengan isi path dari SVG sumber (BOM, `<title>`, `<desc>` dibuang).

- [ ] **Step 4: Ubah `MascotMark.astro` memakai `<use>`**

Markup: `<svg viewBox="0 0 1272 1237" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%"><use href="#gamein-mascot"></use></svg>`. Pertahankan `mascot-mark` dan ukuran wrapper.

- [ ] **Step 5: Pasang `MascotSprite` di `PublicLayout.astro`**

Satu instance, di awal `<body>` (sebelum TopBar).

- [ ] **Step 6: Verifikasi hasil build**

Run: `npm run build`, lalu hitung di `dist/id/katalog/index.html`: jumlah `id="gamein-mascot"` = **1**, jumlah `<use href="#gamein-mascot"` = **3**. Ukuran file turun ±50 KB dibanding sebelum perubahan.

- [ ] **Step 7: Verifikasi visual dengan Playwright**

Buka `/id/katalog/` dan `/id/`, ukur `svgRect` elemen maskot di topbar desktop, topbar mobile, dan drawer. Expected: posisi dan ukuran sama seperti sebelum perubahan (34px desktop, 28px mobile, 30px drawer), tidak jatuh ke baseline.

- [ ] **Step 8: Commit**

```bash
git add src/components/chrome/MascotSprite.astro src/components/chrome/MascotMark.astro src/layouts/PublicLayout.astro tests/mascot.test.ts
git commit -m "perf(chrome): dedupe mascot svg via symbol sprite"
```

---

### Task 4: Search index terpisah dan lazy

**Files:**
- Create: `src/pages/search-index.json.ts`
- Modify: `src/components/search/SearchOverlay.astro`
- Test: `tests/search-index.test.ts`

**Interfaces:**
- Consumes: `getGames()`.
- Produces: endpoint `GET /search-index.json` → `{ games: Array<{ s: string; n: string; y: number; g: string }> }`.

- [ ] **Step 1: Tulis test yang gagal**

```ts
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('search index payload', () => {
  it('entri hanya memuat field pencarian', () => {
    const games = JSON.parse(fs.readFileSync('data/fixtures/catalog-21.json', 'utf8'));
    const shape = Object.keys({ s: '', n: '', y: 0, g: '' });
    const entry = { s: games[0].slug, n: games[0].name, y: games[0].year, g: games[0].genres.join(', ') };
    expect(Object.keys(entry)).toEqual(shape);
  });
});
```

- [ ] **Step 2: Buat endpoint `src/pages/search-index.json.ts`**

Mengembalikan JSON dengan `content-type: application/json`, isi `{ games: [...] }` dari `getGames()`.

- [ ] **Step 3: Ubah `SearchOverlay.astro`**

Hapus `<script type="application/json" id="search-index">` yang berisi semua game. Simpan hanya config kecil (lang, catalogHref, labels). Index diambil saat overlay pertama dibuka: `fetch('/search-index.json')`, simpan di variabel modul, tampilkan teks "memuat" (kunci i18n baru) selama menunggu, dan tangani kegagalan dengan pesan jujur (bukan diam).

- [ ] **Step 4: Tambah kunci i18n**

`search.loading` dan `search.loadFailed` di `id.ts` dan `en.ts`.

- [ ] **Step 5: Verifikasi**

Run: `npm run build`, lalu:
- `dist/id/tentang/index.html` tidak lagi memuat `id="search-index"` dengan daftar game; ukurannya turun ±114 KB.
- `dist/search-index.json` ada dan berisi 21 entri (MVP).
- Playwright: buka halaman, tekan Ctrl+K, ketik `galaga`, hasil muncul; cek Network hanya satu request ke `/search-index.json` walau overlay dibuka dua kali.

- [ ] **Step 6: Commit**

```bash
git add src/pages/search-index.json.ts src/components/search/SearchOverlay.astro src/i18n tests/search-index.test.ts
git commit -m "perf(search): lazy external search index"
```

---

### Task 5: Catalog index untuk filter klien

**Files:**
- Create: `src/lib/card-image.ts`
- Create: `src/pages/catalog-index.json.ts`
- Modify: `src/components/cards/GameCard.astro`

**Interfaces:**
- Consumes: `thumbnailFor`, `getImage`.
- Produces:
  - `cardImage(slug: string): Promise<CardImage | undefined>` di `src/lib/card-image.ts`
  - endpoint `GET /catalog-index.json` → `{ games: Array<{ s, n, y, g, t, p, i?, w?, h? }> }`

- [ ] **Step 1: Implementasi `cardImage`**

Memakai `getImage({ src: thumbnail, width: 460 })` untuk slug yang punya thumbnail; `undefined` untuk yang tidak. Satu-satunya tempat URL kartu dihitung.

- [ ] **Step 2: Pakai `cardImage` di `GameCard.astro`**

Ganti `<Image widths={[232, 464]} ...>` dengan `gameCardMarkup` + `image` dari `cardImage`. Build harus tetap sukses dan kartu tampil.

- [ ] **Step 3: Buat endpoint `catalog-index.json.ts`**

Untuk setiap game hasil `getGames()`, keluarkan `{ s, n, y, g, t, p }` dan tambahkan `i, w, h` bila `cardImage` mengembalikan nilai. Ukur: ukuran file harus di bawah 400 KB mentah.

- [ ] **Step 4: Verifikasi**

Run: `npm run build`. Cek `dist/catalog-index.json` ada, jumlah entri 21, dan `i` hanya ada untuk slug yang punya thumbnail. Bandingkan `i` dengan `src` di HTML kartu halaman katalog: harus sama persis.

- [ ] **Step 5: Commit**

```bash
git add src/lib/card-image.ts src/pages/catalog-index.json.ts src/components/cards/GameCard.astro
git commit -m "feat(catalog): external index with shared card image urls"
```

---

### Task 6: Komponen pagination dan integrasi katalog

**Files:**
- Create: `src/components/ui/Pagination.astro`
- Modify: `src/pages/[lang]/katalog/index.astro`
- Modify: `src/i18n/id.ts`, `src/i18n/en.ts`
- Test: `tests/pagination-ui.test.ts`

**Interfaces:**
- Consumes: `paginate`, `pageLinks`, `PAGE_SIZE`, `card-markup`, `catalog-index.json`.
- Produces:
  - `Pagination.astro` props: `{ lang: Lang; page: number; pages: number; baseHref: string }`
  - `catalogPageHref(lang: Lang, page: number): string` di `src/lib/paths.ts` → `/id/katalog/` untuk page 1, `/id/katalog/halaman/N/` untuk N>1

- [ ] **Step 1: Tulis test yang gagal untuk `catalogPageHref`**

```ts
import { describe, expect, it } from 'vitest';
import { catalogPageHref } from '../src/lib/paths';

describe('catalogPageHref', () => {
  it('halaman 1 memakai URL dasar', () => {
    expect(catalogPageHref('id', 1)).toBe('/id/katalog/');
  });
  it('halaman lain memakai segmen halaman', () => {
    expect(catalogPageHref('en', 3)).toBe('/en/katalog/halaman/3/');
  });
});
```

- [ ] **Step 2: Implementasi `catalogPageHref` dan i18n**

Kunci baru di blok `pagination`: `label` ("Navigasi halaman"/"Pagination"), `previous` ("Sebelumnya"/"Previous"), `next` ("Berikutnya"/"Next"), `pageOf` ("Halaman {page} dari {total}"/"Page {page} of {total}"), `pageLink` ("Halaman {page}"/"Page {page}").

- [ ] **Step 3: Buat `Pagination.astro`**

`<nav aria-label>` berisi tombol sebelumnya, nomor halaman (maksimum 9 entri, gap dirender sebagai elipsis non-interaktif), tombol berikutnya. Halaman aktif memakai `aria-current="page"`. Semua target sentuh minimal 44px. Halaman non-aktif dirender sebagai `<span>`, bukan link.

- [ ] **Step 4: Ubah halaman katalog agar merender 20 kartu**

Server merender hanya `paginate(sorted, page)`. Hapus atribut `data-name/year/genres/...` dari `<li>` (tidak lagi dipakai untuk filter). Sertakan config kecil berisi `page`, `pages`, `perPage`, `indexUrl: '/catalog-index.json'`, `basePath`.

- [ ] **Step 5: Ganti logika filter klien**

Hapus pembacaan DOM (`data-card`, `matches(el)`, `appendChild`). Alur baru: `fetch(indexUrl)` sekali saat pertama dibutuhkan → filter/sort di array → `paginate` → render 20 kartu dengan `gameCardMarkup` → render pagination klien → `history.replaceState` ke `basePath + ?query`. Saat filter berubah, **selalu kembali ke halaman 1**. Saat filter kosong dan pengguna pindah halaman, biarkan link statis bekerja (navigasi biasa).

- [ ] **Step 6: Tangani keadaan memuat dan gagal**

Tampilkan indikator memuat pada grid selama index diambil; jika fetch gagal, tampilkan pesan error jujur dan biarkan kartu statis tetap tampil.

- [ ] **Step 7: Verifikasi**

Run: `npm run check && npm run build && npx vitest run`
Expected: check 0 error, build sukses, semua test PASS.

Playwright pada build MVP:
- Halaman `/id/katalog/` menampilkan 20 kartu; `/id/katalog/halaman/2/` menampilkan 1 kartu.
- Filter `q=galaga` dari halaman 2 menghasilkan 1 hasil dan URL kembali ke `/id/katalog/?...`.
- Filter yang menghasilkan 0 hasil menampilkan empty state, bukan halaman kosong.
- Tanpa JS: halaman 1 menampilkan 20 kartu dan link halaman 2 bisa diklik.

- [ ] **Step 8: Commit**

```bash
git add src/components/ui/Pagination.astro src/pages/[lang]/katalog/index.astro src/pages/[lang]/katalog/halaman src/lib/paths.ts src/i18n tests/pagination-ui.test.ts
git commit -m "feat(catalog): static numbered pagination with client-side filtering"
```

---

### Task 7: Pagination koleksi

**Files:**
- Modify: `src/components/eve/CollectionView.astro`
- Create: `src/pages/[lang]/koleksi/[dimensi]/halaman/[page].astro`
- Create: `src/pages/[lang]/koleksi/[dimensi]/[nilai]/halaman/[page].astro`
- Modify: `src/pages/[lang]/koleksi/[dimensi]/[nilai].astro`
- Modify: `src/lib/paths.ts`

**Interfaces:**
- Consumes: `paginate`, `Pagination.astro`, `collectionValues`, `gamesForValue`.
- Produces:
  - `collectionPageHref(lang, dimension, valueId: string | null, page: number): string`

- [ ] **Step 1: Implementasi `collectionPageHref` + test**

```ts
expect(collectionPageHref('id', 'platform', null, 1)).toBe('/id/koleksi/platform/');
expect(collectionPageHref('id', 'platform', null, 3)).toBe('/id/koleksi/platform/halaman/3/');
expect(collectionPageHref('en', 'genre', 'shooter', 1)).toBe('/en/koleksi/genre/shooter/');
expect(collectionPageHref('en', 'genre', 'shooter', 2)).toBe('/en/koleksi/genre/shooter/halaman/2/');
```

- [ ] **Step 2: Tambah prop `page` ke `CollectionView`**

`CollectionView` memotong daftar dengan `paginate` dan merender `Pagination`. Jumlah di header tetap menampilkan total keseluruhan, bukan jumlah di halaman.

- [ ] **Step 3: Buat dua route pagination**

`getStaticPaths` menghasilkan halaman 2..N saja (halaman 1 sudah ditangani route lama). Jangan membuat route untuk halaman 1 agar tidak ada dua URL untuk konten yang sama.

- [ ] **Step 4: Verifikasi**

Run: `npm run build`. Cek: `/id/koleksi/platform/halaman/2/` ada, jumlah kartu 20, dan tidak ada `/halaman/1/` di `dist`. Cek juga kanonik halaman 2 mengarah ke dirinya sendiri.

- [ ] **Step 5: Commit**

```bash
git add src/components/eve/CollectionView.astro src/pages/[lang]/koleksi src/lib/paths.ts
git commit -m "feat(collections): static pagination for collection listings"
```

---

### Task 8: `noindex` untuk halaman platform tipis

**Files:**
- Modify: `src/layouts/BaseLayout.astro`
- Modify: `src/layouts/PublicLayout.astro`
- Modify: `src/components/eve/CollectionView.astro`
- Modify: `src/pages/[lang]/koleksi/[dimensi]/[nilai].astro`
- Test: `tests/thin-platform.test.ts`

**Interfaces:**
- Consumes: `collectionValues`.
- Produces: `PublicLayout` prop `noindex?: boolean` → `<meta name="robots" content="noindex, follow">`.

- [ ] **Step 1: Tulis test yang gagal**

```ts
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('thin platform policy', () => {
  it('ambang ditetapkan 2 record', () => {
    const games = JSON.parse(fs.readFileSync('data/games.json', 'utf8'));
    const counts = new Map<string, number>();
    for (const g of games) for (const p of g.platforms ?? []) counts.set(p, (counts.get(p) ?? 0) + 1);
    const thin = [...counts.values()].filter((n) => n <= 2).length;
    expect(counts.size).toBe(224);
    expect(thin).toBe(125);
  });
});
```

- [ ] **Step 2: Tambah prop `noindex`**

`BaseLayout` merender meta robots bila `noindex` benar. `PublicLayout` meneruskan.

- [ ] **Step 3: Terapkan di `CollectionView`**

`noindex = dimension === 'platform' && selected !== null && selected.count <= 2`.

- [ ] **Step 4: Verifikasi di hasil build**

Run: `npm run build`, lalu periksa satu halaman tipis (mis. platform dengan 1 record) mengandung `noindex, follow`, dan satu halaman tebal tidak mengandungnya. Catat 3 contoh slug tipis dan 1 tebal sebagai bukti.

- [ ] **Step 5: Commit**

```bash
git add src/layouts src/components/eve/CollectionView.astro src/pages/[lang]/koleksi tests/thin-platform.test.ts
git commit -m "feat(seo): noindex thin platform collection pages"
```

---

### Task 9: Verifikasi akhir dan pengukuran ulang skala v1

**Files:**
- Modify: `research/reports/evidence-gate-database-backend.md` (tambahkan section hasil)
- Modify: `CHECKPOINT.md`

- [ ] **Step 1: Verifikasi MVP**

Run: `npm run check && npm run test && npm run build`
Expected: 0 error; semua test PASS; build sukses.

- [ ] **Step 2: Ukur ulang spike v1 dengan kode baru**

Salin `src/`, `public/`, config ke `.cache/gate/spike2/`, isi dataset 1.496 record, build, lalu ukur dengan skrip yang sudah ada (`measure-spike.mjs`, `measure-filter.js`, `measure-requests.js`).

- [ ] **Step 3: Bandingkan sebelum vs sesudah**

Isi tabel: halaman total, ukuran `dist`, rata-rata HTML, halaman katalog, p95 filter, jumlah node DOM, jumlah request. Expected: p95 ≤ 5 ms, halaman katalog ≤ 130 KB, `dist` turun drastis.

- [ ] **Step 4: Jalankan reviewer read-only**

Subagent terpisah, tanpa izin edit, memverifikasi sendiri seluruh klaim.

- [ ] **Step 5: Perbarui laporan dan `CHECKPOINT.md`**

Catat angka sebelum/sesudah, deviasi, dan yang belum terverifikasi.

- [ ] **Step 6: Berhenti dan minta approval**

Tidak commit tag tanpa persetujuan user.
