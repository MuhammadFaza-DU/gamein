# Front End Build (Catalog MVP, fixture 21 record) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun Front End `gamein` (Astro + Tailwind v4 + vanilla TypeScript) dari canvas `design.pen` dan kontrak `DESIGN.md`: seluruh route Catalog MVP — Jelajah (poros), Baca, dan Main/Arcade — bilingual ID/EN, dark/light, sumber data fixture 21 record, tanpa backend.

**Architecture:** Astro static output; semua halaman dirender saat build dari `data/fixtures/catalog-21.json`. Interaksi (search, filter, tema, drawer, sheet, mini-game) memakai island vanilla TypeScript per fitur; tanpa framework UI. Token desain sebagai CSS custom properties + Tailwind v4 `@theme inline`; dua belas peran tipografi sebagai kelas `.t-*` (satu-satunya ukuran teks yang boleh dipakai). Konten Baca via Astro Content Collection `baca`.

**Tech Stack:** Astro 5, Tailwind CSS v4 (`@tailwindcss/vite`), TypeScript strict, `astro-icon` + `@iconify-json/lucide` (ikon UI placeholder = persis canvas, satu titik swap), `@fontsource-variable/bricolage-grotesque` + `@fontsource-variable/hanken-grotesk` (self-host, Rp0), Vitest, `@astrojs/check`, `yaml` (test membandingkan tokens.css vs DESIGN.md).

**Spec:** `PRD.md` (§2 IA/user stories, §4 teknis), `DESIGN.md` (kontrak implementasi, approved 2026-10-18), `design.pen` (sumber visual + copy), `CHECKPOINT.md` (status), `design/README.md` (peta canvas).

## Global Constraints

- Data hanya dari `data/fixtures/catalog-21.json`. Dilarang membuat angka, statistik, nama game, atau kutipan yang tidak ada di fixture. Field kosong tidak ditampilkan sebagai fakta.
- Semua warna/radius/spacing/tipografi mengikuti `DESIGN.md` (26 warna + tabel Themes light, 12 peran tipografi, 12 spacing, 10 radius). Tidak ada nilai ad-hoc baru.
- Dua tema (dark default, light via `html[data-theme="light"]`, persist `localStorage: gamein.theme`, tanpa flash). Dua locale (`/id`, `/en`) dengan `html lang`, canonical, dan `hreflang` benar.
- Copy UI diambil dari canvas untuk screen terkait (ID dan EN). Tanpa em dash. Tanpa drop shadow, gradient, glow. Copy = konten nyata; tanpa lorem ipsum, tanpa badge dekoratif (BETA/NEW).
- Warna `era-*` hanya di dalam art kartu. `accent` hanya untuk aksi utama, marker nav aktif, chip aktif, focus ring. `accent-strong` (#567015) untuk teks accent di light.
- Aksesibilitas: target sentuh ≥44px, fokus keyboard terlihat, urutan heading benar, skip link, `prefers-reduced-motion` mematikan semua `transform` (opacity tetap tanpa durasi).
- Motion mengikuti tabel kontrak `DESIGN.md`: fast 120 / base 180 / slow 240 / hero 400 ms; easing masuk `cubic-bezier(0.16,1,0.3,1)`, keluar `cubic-bezier(0.4,0,1,1)`; satu momen hero per halaman; hanya `transform` + `opacity`.
- Konten utama (baca tanpa JS) tetap tersedia; search/filter/game adalah progressive enhancement.
- Artikel Baca: 6 draf (status `draf`) ditulis ulang dari ringkasan Wikipedia (bukan salinan), sumber dicantumkan, menunggu tinjauan manusia sebelum `terbit`.
- Thumbnail resmi dari `design/images/` dipakai (risiko lisensi ditanggung user, dicatat di CHECKPOINT); fallback cover prosedural tetap diimplementasikan.
- Ikon UI memakai Lucide via wrapper `src/components/ui/Icon.astro` (satu-satunya titik swap ke set Recraft). Aset brand dari `design/brand/`.
- Commit/tag/push HANYA dengan izin eksplisit user. Tiap titik stabil: tawarkan checkpoint (`stable-YYYY-MM-DD-vN`).
- Semua artefak sementara di `.cache/`; tidak menulis di luar root project.
- Jangan sentuh `design.pen` selain via MCP Pen. Jangan mengubah `data/games.json` dan pipeline Phase 0.

## Review Focus

- Pencarian diakritik & case: `pokemon` menemukan `Pokémon`; query kosong = semua hasil. → test di Task 4.
- URL filter invalid/duplikat (`?g=nonexist`, nilai tak dikenal): dipulihkan dengan notice + reset, bukan error diam. → test di Task 5.
- Kombinasi filter tanpa hasil: empty state menyebut penyebab + aksi hapus filter. → fungsi `explainNoResults()` + test di Task 4.
- Tema/locale tidak saling merusak: first paint tanpa flash tema salah; `prefers-reduced-motion` + tema + locale tidak menabrak. → render check Task 6/17.
- Game: skor akurat, fokus keyboard berpindah benar antara kontrol DOM dan papan, storage diblokir/rusak tidak mematahkan halaman. → test Task 14.
- Copy fixture: deskripsi bahasa sumber diberi label; field kosong tidak dirender. → `visibleDetailFields()` + test Task 4/11.

## Struktur File (dikunci)

```text
package.json  astro.config.mjs  tsconfig.json
public/favicon.svg                     (dari design/brand/mascot-head.svg)
src/styles/tokens.css                  (design tokens + @theme inline + tema dark/light)
src/styles/typography.css              (12 peran .t-*)
src/styles/global.css                  (base, reset halus, focus, reduced-motion, fontsource)
src/i18n/index.ts  src/i18n/id.ts  src/i18n/en.ts
src/lib/catalog.ts                     (tipe, load fixture, search, filter, facets)
src/lib/filter-url.ts                  (parse/serialize/recover URL state)
src/lib/format.ts                      (format tanggal/angka per locale)
src/lib/thumbnails.ts                  (peta slug -> file di src/assets/games/)
src/assets/games/*.{jpg,png,jpeg}      (salinan 21 thumbnail dari design/images/)
src/games/engine.ts                    (loop, input, storage aman, announcer)
src/games/snake.ts  src/games/breakout.ts  src/games/memory.ts
src/content.config.ts                  (schema collection baca)
src/content/baca/*.md                  (6 draf artikel)
src/layouts/BaseLayout.astro           (head, meta, lang, canonical/hreflang, tema init, skip link, backdrop)
src/layouts/PublicLayout.astro         (chrome penuh: TopBar + Sidebar/Footer/Drawer/BottomNav + SearchOverlay)
src/components/chrome/TopBar.astro  Sidebar.astro  Footer.astro  MobileBottomNav.astro
src/components/chrome/MobileDrawer.astro  MoleculeBackdrop.astro
src/components/ui/Icon.astro  Button.astro  IconButton.astro  Chip.astro  Badge.astro
src/components/ui/Field.astro  SearchField.astro  ThemeToggle.astro
src/components/state/EmptyState.astro  ErrorState.astro  LoadingState.astro
src/components/cards/GameCard.astro  FeaturedCard.astro  EditorialCard.astro  ProceduralCover.astro
src/components/eve/DecadeRail.astro  SectionHeader.astro
src/components/catalog/FilterBar.astro  ResultCount.astro
src/components/search/SearchOverlay.astro
src/components/game/BoardFrame.astro  Hud.astro  Overlay.astro
src/pages/index.astro                  (redirect / -> /id/)
src/pages/404.astro                    (fallback hosting)
src/pages/[lang]/index.astro           (Home)
src/pages/[lang]/katalog/index.astro   src/pages/[lang]/katalog/[slug].astro
src/pages/[lang]/koleksi/[dimensi]/index.astro   (dekade|genre|tema|platform)
src/pages/[lang]/baca/index.astro      src/pages/[lang]/baca/[slug].astro
src/pages/[lang]/arcade/index.astro    src/pages/[lang]/arcade/[slug].astro (snake|breakout|memory-match)
src/pages/[lang]/tentang/index.astro   src/pages/[lang]/404.astro
tests/tokens.test.ts  i18n.test.ts  catalog.test.ts  filter-url.test.ts
tests/covers.test.ts  games.test.ts  content.test.ts
```

Route: `/` → `/id/`; `/id|en/` home; `/id|en/katalog`; `/id|en/katalog/[slug]`; `/id|en/koleksi/{dekade,genre,tema,platform}`; `/id|en/baca`; `/id|en/baca/[slug]` (ID saja); `/id|en/arcade`; `/id|en/arcade/{snake,breakout,memory-match}`; `/id|en/tentang`; `/id|en/404`.

Query katalog/koleksi: `q` (string), `g` (genre, koma), `t` (tema, koma; nilai khusus `tidak-tercatat`), `p` (platform, koma), `dari` (tahun, number), `sampai` (tahun, number). Koleksi: `nilai` (chip aktif).

**Gaps filled (kanvas diam, diisi dari DESIGN.md + PRD, dicatat juga di Final Report):**
- Reflow 768–1280: grid katalog 5 kolom ≥1280, 4 kolom ≥1024, 3 kolom ≥768, 2 kolom <768; sidebar tampil ≥1024, di bawah itu drawer + bottom nav; top bar 72/60.
- Pagination: 21 record = satu halaman; canonical = base URL. Load-more/pagination ditunda ke Catalog v1.
- Kanvas tidak menggambar `loading` untuk katalog statis; `State/Loading` dipakai untuk image placeholder + init game. Tidak ada latency palsu.

---

### Task 1: Scaffold & tooling

**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `public/favicon.svg`, `src/pages/index.astro` (stub), `.gitignore` (tambah `dist/`, `.astro/` bila belum — sudah ada).

**Interfaces — Produces:** npm scripts `dev | build | preview | check | test`.

- [ ] Step 1: Tulis `package.json` (name `gamein`, private) dengan deps: `astro`, `@tailwindcss/vite`, `tailwindcss`, `astro-icon`, `@iconify-json/lucide`, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/hanken-grotesk`; devDeps: `typescript`, `@astrojs/check`, `vitest`, `yaml`. Scripts: `dev: astro dev`, `build: astro build`, `preview: astro preview`, `check: astro check`, `test: vitest run`.
- [ ] Step 2: Tulis `astro.config.mjs`: `output: 'static'`, `site: process.env.SITE_URL ?? 'http://localhost:4321'`, `redirects: { '/': '/id/' }`, `vite: { plugins: [tailwindcss()] }`, integrations: `icon()`.
- [ ] Step 3: Tulis `tsconfig.json` extends `astro/tsconfigs/strict`.
- [ ] Step 4: Salin `design/brand/mascot-head.svg` → `public/favicon.svg`.
- [ ] Step 5: `npm install` (background jika perlu), lalu `npm run build`.
  Expected: build sukses, `dist/` berisi halaman stub.
- [ ] Step 6: `npm run check` Expected: 0 error.
- [ ] Checkpoint: tawarkan commit ke user (tanpa izin = lanjut tanpa commit).

### Task 2: Design tokens & typography

**Files:** Create `src/styles/tokens.css`, `src/styles/typography.css`, `src/styles/global.css`, `tests/tokens.test.ts`.

**Interfaces — Produces:** CSS vars tema (`--bg`, `--surface`, ..., `--era-1950`..`--era-2020`), utility Tailwind (`bg-bg`, `bg-surface`, `text-text`, `text-muted`, `border-border`, `rounded-card`, `rounded-chip`, dst), kelas peran `.t-numeral-hero` s.d. `.t-eyebrow`.

- [ ] Step 1: Tulis `tokens.css` — `@import "tailwindcss";` + `:root` nilai dark + `html[data-theme="light"]` nilai light (persis tabel DESIGN.md) + `@theme inline` memetakan `--color-*`, `--radius-*`, `--spacing-*` (spacing default 4px × n sudah cocok).
- [ ] Step 2: Tulis `typography.css` — 12 kelas peran dengan font-family, size, line-height, weight, letter-spacing persis DESIGN.md; import fontsource di `global.css` (`@fontsource-variable/...`).
- [ ] Step 3: Tulis `global.css` — reset halus, `::selection`, `:focus-visible` (3px accent ring, offset 2), `prefers-reduced-motion` global kill untuk transform/animasi, scrollbar netral.
- [ ] Step 4: Tulis `tests/tokens.test.ts`: parse frontmatter `DESIGN.md` (pakai `yaml`) dan `tokens.css`; assert setiap warna/radius/spacing bernilai sama; assert 12 kelas `.t-*` ada dan nilainya cocok; assert semua warna light di `html[data-theme="light"]` cocok tabel Themes.
- [ ] Step 5: `npx vitest run tests/tokens.test.ts` Expected: PASS.
- [ ] Step 6: `npm run build` Expected: PASS.

### Task 3: i18n

**Files:** Create `src/i18n/id.ts`, `src/i18n/en.ts`, `src/i18n/index.ts`, `tests/i18n.test.ts`.

**Interfaces — Produces:** `type Lang = 'id' | 'en'`; `const LANGS: Lang[]`; `type TKey = keyof typeof id`; `t(lang: Lang, key: TKey, vars?: Record<string, string|number>): string`; `otherLang(lang): Lang`; `localeTag(lang): 'id-ID' | 'en-US'`.

- [ ] Step 1: Tulis `id.ts` + `en.ts` dengan seluruh string UI (nav 8 baris, top bar, footer `© 2026 GameIn. Built by Muhammad Faza.` + tautan Tema, search overlay, katalog, koleksi (4 header), detail, baca, arcade, game (kontrol/HUD/overlay), tentang, 404, empty/error/loading). **Copy diambil dari canvas per screen saat task halaman; string dasar chrome disiapkan sekarang** (placeholder key terisi saat task halaman berjalan — daftar key lengkap dikunci di Task 6).
- [ ] Step 2: Tulis `index.ts` (helper `t`, plural sederhana `{n} game/games`, format angka per locale via `Intl`).
- [ ] Step 3: Tulis `tests/i18n.test.ts`: kunci `id` dan `en` identik (rekursif); tidak ada string berisi em dash (`—`) atau `–`; tidak ada string kosong.
- [ ] Step 4: `npx vitest run tests/i18n.test.ts` Expected: PASS.

### Task 4: Data layer katalog

**Files:** Create `src/lib/catalog.ts`, `tests/catalog.test.ts`.

**Interfaces — Produces:** `type Game` (id, name, slug, description, genres, themes, platforms, developers, publishers, series, firstRelease, year, steamAppId?, sources); `getGames(): Game[]`; `searchGames(games, q): Game[]`; `type FilterState`; `filterGames(games, f): Game[]`; `computeFacets(games): { genres, themes, platforms, decades }` (map nilai → count); `decadeOf(year): number` (mis. 1976 → 1970); `eraTokenOf(year): 'era-1950'..'era-2020'`; `explainNoResults(f): { cause: TKey; actions: TKey[] }`; `visibleDetailFields(game): Array<{key, label: TKey, value: string}>` (hanya field terisi).

- [ ] Step 1: Implement `catalog.ts` (import JSON fixture langsung; normalisasi pencarian: lowercase + `normalize('NFD')` buang `\p{Diacritic}`; filter: AND antar-dimensi, OR dalam dimensi; tema `tidak-tercatat` = `themes.length === 0`).
- [ ] Step 2: Tulis `tests/catalog.test.ts`:
  - `searchGames(_, 'POKEMON')` menemukan record sintetis bernama `Pokémon` (data uji lokal di test).
  - Case-insensitive + diakritik pada fixture nyata (`SPACEWAR!` → spacewar).
  - Filter genre `Shooter` → 4; `Simulation` → 3; kombinasi `Shooter + tema Sci-Fi` → 3 (spacewar, asteroids, alien-swarm); rentang 1990–1999 → 3; tema `tidak-tercatat` → 15.
  - Facets cocok angka terverifikasi CHECKPOINT: genre (Semua 21, Shooter 4, Simulation 3, Puzzle 2, RPG 2); dekade (1950:2, 1960:1, 1970:3, 1980:3, 1990:3, 2000:3, 2010:3, 2020:3); platform (Windows 14, Linux 6, Android 5, macOS 4).
  - `visibleDetailFields` tidak pernah memuat field kosong; `explainNoResults` menyebut filter yang dipakai.
- [ ] Step 3: `npx vitest run tests/catalog.test.ts` Expected: PASS.

### Task 5: Filter URL state

**Files:** Create `src/lib/filter-url.ts`, `tests/filter-url.test.ts`.

**Interfaces — Produces:** `parseFilter(input: URLSearchParams): FilterState`; `serializeFilter(f): string`; `recoverFilter(f, facets): { state: FilterState; invalid: string[] }`; konstanta `FILTER_KEYS`.

- [ ] Step 1: Implement: `q`, `g`, `t`, `p` (comma-split, trim, buang duplikat, urutkan stabil), `dari`/`sampai` integer; serialize mempertahankan urutan kanonik.
- [ ] Step 2: Tulis test: round-trip `parse(serialize(x)) === x` untuk 8 kasus (termasuk platform dengan spasi `Xbox Series X and Series S` dan tema `tidak-tercatat`); `?g=nonexist` → `recoverFilter` mengembalikan `invalid: ['g:nonexist']` dan state bersih; nilai tahun non-angka diabaikan; URL kosong = filter kosong.
- [ ] Step 3: `npx vitest run tests/filter-url.test.ts` Expected: PASS.

### Task 6: Layout & chrome

**Files:** Create `src/layouts/BaseLayout.astro`, `src/layouts/PublicLayout.astro`, `src/components/chrome/{TopBar,Sidebar,Footer,MobileBottomNav,MobileDrawer,MoleculeBackdrop}.astro`, `src/components/ui/{Icon,ThemeToggle,SearchField,IconButton}.astro`.

**Interfaces — Consumes:** T2 tokens, T3 `t()`. **Produces:** `BaseLayout({ lang, title, description, path })` (meta, canonical/hreflang dari `Astro.site` + `path`, tema init inline script, skip link, `<slot/>`); `PublicLayout({ lang, active })` (`active: 'katalog'|'dekade'|'genre'|'tema'|'platform'|'main'|'baca'|'tentang'`); `Icon({ name, size = 17 })` (map nama semantik → `lucide:*`); `ThemeToggle({ lang })`.

- [ ] Step 1: Baca chrome dari canvas (screen 01/02/04/06/10/11/17/28 + boards `Chrome and rails`, `Mobile components`) via pencil (`read_skill` dulu, lalu operasi read) — ekstrak copy ID/EN, ukuran (topbar 72/60, sidebar 248, bottom nav 64), struktur 8 baris nav + ikon per baris.
- [ ] Step 2: Implement TopBar (maskot + wordmark dua warna; search field; nav pilar; toggle tema; badge bahasa), Sidebar (grup JELAJAH/PILAR, 8 baris, marker aktif accent 3px, count hanya baris aktif dari facets), Footer (desktop/mobile/game), MobileBottomNav, MobileDrawer (focus trap dasar, Esc, scrim `overlay`), MoleculeBackdrop (decorative `aria-hidden`, drift lambat, mati saat reduced-motion).
- [ ] Step 3: Implement BaseLayout (tema init script anti-flash; canonical/hreflang; `lang` atribut; fontsource import).
- [ ] Step 4: Pasang PublicLayout di halaman stub Home/`[lang]/index.astro`; `npm run build`.
- [ ] Step 5: Render check cepat: `npx playwright-cli` (per skill) buka `/id/` di 375/768/1280 — chrome utuh, tanpa scroll horizontal, bottom nav <1024, sidebar ≥1024; toggle tema tidak flash saat reload. Expected: lulus; catat deviasi.

### Task 7: UI components

**Files:** Create `src/components/ui/{Button,IconButton,Chip,Badge,Field}.astro`, `src/components/state/{EmptyState,ErrorState,LoadingState}.astro`.

**Interfaces — Produces:** `Button({ variant: 'primary'|'secondary'|'ghost', href?, type?, disabled?, loading? })`; `Chip({ label, count?, active?, href? })`; `Badge({ kind: 'era'|'status', tone?, label })`; `Field({ label, hint?, error? })`; state components `EmptyState({ title, body, actions })`, ditto Error/Loading.

- [ ] Step 1: Implement persis spesifikasi Components DESIGN.md (pill primary padding 14/24; secondary border 1.5 `border-strong`; ghost radius chip; icon 44×44; chip pill aktif `accent`+`accent-ink`, pasif `raised`+`border`; badge era radius badge + warna era **hanya di art kartu**, jadi badge era memakai netral `raised` — ikuti canvas).
- [ ] Step 2: Implement state components (empty menyebut penyebab + aksi; loading tanpa kedip).
- [ ] Step 3: `npm run build` + spot render specimen di halaman Home stub. Expected: PASS.

### Task 8: Cards & covers

**Files:** Create `src/components/cards/{GameCard,FeaturedCard,EditorialCard,ProceduralCover}.astro`, `src/lib/thumbnails.ts`, `tests/covers.test.ts`; Copy `design/images/*` → `src/assets/games/` (nama = slug fixture; simpan ekstensi asli).

**Interfaces — Produces:** `GameCard({ game, lang, variant? })` (232×`art 150`; art = thumbnail asli via `astro:assets` bila ada, fallback `ProceduralCover`); `ProceduralCover({ game, size })`; `variantFor(slug): 'bars'|'orbit'|'signal'` (hash deterministik); `coverTint(year): var(--era-*)`.

- [ ] Step 1: Salin 21 thumbnail; tulis peta `thumbnails.ts` (slug → import). Catat di CHECKPOINT: thumbnails di-track di repo atas keputusan user, risiko lisensi ditanggung user.
- [ ] Step 2: Implement komponen (hover art `scale(1.02)` sesuai kontrak motion; meta judul/tahun/genre dari fixture; alt text `"{name} ({year})"`).
- [ ] Step 3: Tulis `tests/covers.test.ts`: `variantFor` deterministik + ketiga varian terpakai pada 21 slug; `coverTint` memetakan tahun ke token era yang benar di batas (1958→era-1950, 1960→era-1960, 1989→era-1980).
- [ ] Step 4: `npx vitest run tests/covers.test.ts` + `npm run build` Expected: PASS.

### Task 9: Home

**Files:** Create `src/pages/[lang]/index.astro` (replace stub), pakai `src/components/eve/{DecadeRail,SectionHeader}.astro`.

**Interfaces — Consumes:** T4/T6/T7/T8. **Produces:** `DecadeRail({ games, lang, activeDecade? })` (timeline 8 stop, panel aktif dengan 3 cover nyata; tinggi 132; mengikuti redesign CHECKPOINT 6.2).

- [ ] Step 1: Baca screen 01 (Home dark ID), 10 (Home light), 18 (Home EN), 11 (mobile) via pencil — ekstrak struktur section, copy, urutan. Hero = search + katalog dominan di atas fold; rail "Klik dekade untuk melihat isinya" / "Click a decade to see what is in it"; quick filter `1990-an` tidak `1990s`.
- [ ] Step 2: Implement Home (hero, search field ke `/katalog?q=`, DecadeRail, section kurasi dari fixture asli, section Genre, jalan masuk Main/Baca). Semua item klik menuju halaman yang benar-benar ada (Arcade/Baca sudah dibangun di task nanti — href final ditulis sekarang, halaman menyusul dalam fase yang sama; jangan tinggalkan link mati di akhir fase).
- [ ] Step 3: Render check 375/768/1280 dark+light. Expected: sesuai kanvas; deviasi catat.

### Task 10: Catalog & search

**Files:** Create `src/pages/[lang]/katalog/index.astro`, `src/components/catalog/{FilterBar,ResultCount}.astro`, script island `src/lib/catalog-island.ts`.

**Interfaces — Consumes:** T4/T5/T7/T8/T6 search overlay (Task 15 mengisi overlay; field top bar untuk sekarang mengarah ke `/katalog`).

- [ ] Step 1: Baca screen 02, 09 (filter open), 26 (light), 28 (EN), 12 (mobile) via pencil — copy, struktur FilterBar, state chip.
- [ ] Step 2: Render semua 21 kartu statis (tanpa JS = katalog tetap terbaca; grid 5/4/3/2). FilterBar: chips facet (top-N + "Lihat semua" expand) + rentang tahun (`dari`/`sampai`); ResultCount "Menampilkan X dari 21"; sinkron URL dua arah (island membaca/menulis `URLSearchParams`, `replaceState`); invalid → notice + reset; kosong → `EmptyState` dari `explainNoResults`.
- [ ] Step 3: Render check + interaksi manual via playwright-cli: ketik query, klik chip, reload mempertahankan state, kombinasi kosong menampilkan empty state. Expected: lulus.

### Task 11: Detail

**Files:** Create `src/pages/[lang]/katalog/[slug].astro`.

- [ ] Step 1: Baca screen 03, 27, 29, 13 (mobile) via pencil — copy label, susunan meta.
- [ ] Step 2: Implement: `getStaticPaths` = 21 slug; cover besar (thumbnail/fallback), judul + tahun + badge era + genre/tema chips, meta (developer, publisher, platform, series — hanya yang terisi via `visibleDetailFields`), deskripsi dengan label bahasa sumber + daftar `sources` (link eksternal dengan penanda), "Tulis terkait" hanya bila ada artikel terkait (Task 13), kembali ke katalog dengan query tersimpan (`sessionStorage: gamein.lastCatalog`).
- [ ] Step 3: `npm run build` memastikan 21×2 halaman detail tergenerate. Expected: 42 halaman; spot check 3 slug.

### Task 12: Collections (4 halaman)

**Files:** Create `src/pages/[lang]/koleksi/[dimensi]/index.astro`.

**Interfaces:** `getStaticPaths` → 2 lang × 4 dimensi; chip aktif via `?nilai=`; chip top-6 + "Lihat semua" (keputusan user); count nyata (dekade 2/1/3/3/3/3/3/3; genre Semua 21, Shooter 4, Simulation 3, Puzzle 2, RPG 2, dst; platform Windows 14, Linux 6, Android 5, macOS 4).

- [ ] Step 1: Baca screen 21–24 via pencil — 4 varian header, copy ID/EN.
- [ ] Step 2: Implement satu template + 4 header; grid dari `filterGames`; backdrop molekul ikut.
- [ ] Step 3: Render check 4 halaman × 2 lang. Expected: lulus.

### Task 13: Baca

**Files:** Create `src/content.config.ts`, `src/content/baca/{spacewar,tennis-for-two,colossal-cave-adventure,minesweeper,galaga,nethack}.md`, `src/pages/[lang]/baca/index.astro`, `src/pages/[lang]/baca/[slug].astro`, `tests/content.test.ts`.

**Interfaces — Produces:** schema: `{ title, description, slug, contentType: 'review'|'artikel', lang: 'id'|'en', date, status: 'draf'|'terbit', relatedGames: string[], sources: {kind,url,title?}[] }`.

- [ ] Step 1: Tulis 6 draf (bahasa ID; 3–5 paragraf pendek, ditulis ulang dari ringkasan Wikipedia yang sudah diambil; tiap fakta tertaut ke `sources`; tanpa em dash; gaya sesuai `antislop-copywriting`; `status: draf`). Tambah blok catatan editorial di halaman: "Draf menunggu tinjauan manusia sebelum terbit."
- [ ] Step 2: Tulis `content.config.ts` (Zod) + test: `relatedGames` semua ada di fixture; `sources.length ≥ 1` dengan URL http(s); `status: 'draf'`; tidak ada em dash.
- [ ] Step 3: Baca screen 04, 05, 19 via pencil — index empty/populated honest + template artikel berlabel. Implement index ID (kartu editorial: status badge, tanggal, game terkait) + EN (empty state jujur "belum ada tulisan bahasa Inggris") + halaman artikel (standfirst, body markdown, sumber, game terkait, tanpa skor karena skala review belum ditentukan).
- [ ] Step 4: `npx vitest run tests/content.test.ts` + build. Expected: PASS; 6 halaman ID + index 2 lang.

### Task 14: Arcade hub & 3 mini-game

**Files:** Create `src/pages/[lang]/arcade/index.astro`, `src/pages/[lang]/arcade/[slug].astro`, `src/components/game/{BoardFrame,Hud,Overlay}.astro`, `src/games/{engine,snake,breakout,memory}.ts`, `tests/games.test.ts`.

**Interfaces — Produces:** `snakeScore(foodEaten: number, level: number): number` (= Σ10×level per food, level = 1+⌊food/5⌋); `breakoutBrickPoints(level)` (= level); `breakoutClearBonus()` (= 100); `memoryScore(moves: number, seconds: number)` (= max(0, 10000 − moves×80 − seconds×20)); `safeStorageGet/Set(key, best)` (try/catch, null saat diblokir); `createSnake/breakout/memory({ canvas, controls, announce }): { start, pause, resume, reset, destroy }`.

**Spesifikasi (PRD baseline + angka konkret; dari PRD §US-C1 — detail di sini supaya implementasi tidak menebak):**
- Kontrol umum: tombol DOM Start/Pause/Reset/Kembali + Fullscreen; instruksi dan status (skor/level) terlihat sebelum mulai; `aria-live="polite"` untuk skor dan state; `localStorage` key `gamein.{snake|breakout|memory}.best` (opsional, gagal-aman).
- Snake: grid 24×24 (mulai 3 segmen), step `max(60, 180 − (level−1)×24)` ms; makan +10×level; level naik tiap 5 makanan; tabrak dinding/diri = selesai; panah/WASD + swipe.
- Breakout: kanvas 4:3 (logis 800×600), 10×6 bata, 5 level, 3 nyawa; paddle panah/mouse/drag; kecepatan bola 300 px/s +12% per level; bata = 1×level poin; level bersih tanpa kehilangan nyawa +100.
- Memory: 4×4, 8 pasang (piktogram Lucide + label, bukan emoji), pencocokan lewat Tab + Enter/Space maupun klik/tap; `moves` = jumlah percobaan pasangan.
- Reduced motion: tanpa animasi balik kartu/transisi; semua kontrol tetap DOM-focusable saat game berjalan.

- [ ] Step 1: Baca screen 06, 07, 08, 20, 25, 30, 31 via pencil — HUD, board frame, overlay start/pause, fullscreen (chrome hilang).
- [ ] Step 2: Implement `engine.ts` + test `games.test.ts` (skor, storage gagal-aman, `memoryScore` minimum 0).
- [ ] Step 3: Implement 3 game + halaman arcade (hub: 3 kartu + kontrol/tujuan; halaman game: shell + fullscreen button + back). **Kandidat subagent:** setelah engine + shell selesai di sesi utama, 1 subagent implementer boleh mengambil satu game yang tersisa, wajib di-review read-only sebelum fase dinyatakan selesai (aturan project).
- [ ] Step 4: `npx vitest run tests/games.test.ts` + build + render check 375/1280 (keyboard pass manual: Tab ke kontrol, Enter start, pause, reset). Expected: lulus.

### Task 15: Search overlay, Tentang, 404

**Files:** Create `src/components/search/SearchOverlay.astro` (pasang di PublicLayout), `src/pages/[lang]/tentang/index.astro`, `src/pages/[lang]/404.astro`, `src/pages/404.astro`.

- [ ] Step 1: Baca screen 14 (search overlay), 16 (About), 15 (404) via pencil.
- [ ] Step 2: Implement SearchOverlay: `dialog`, buka via Ctrl/⌘+K dan klik field, hasil live dari `searchGames` (maks 8 item + "Lihat semua hasil"), navigasi panah, Esc tutup, fokus kembali ke pemicu; tanpa nav/footer di overlay.
- [ ] Step 3: Implement Tentang (sumber data Wikidata CC0, metodologi Phase 0, batasan jujur, status lisensi thumbnail apa adanya, kredit) dan 404 (ID/EN + fallback root).
- [ ] Step 4: Render check overlay + tentang + 404. Expected: lulus.

### Task 16: Motion pass

**Files:** Modify semua komponen ber-`transition`/`animation`; Create `src/styles/motion.css` bila perlu.

- [ ] Step 1: Implement tabel kontrak motion DESIGN.md satu per satu (button hover/tekan scale(0.98); chip; marker sidebar; thumb ThemeToggle translateX; drawer/sheet translate + scrim; overlay game opacity; art kartu scale(1.02); rail stop opacity; focus ring muncul seketika; hero reveal translateY(12px)+opacity 400ms ease-out **sekali per halaman**).
- [ ] Step 2: Audit "ANIMATE / DON'T" + tabel spec (Element | Trigger | Property | Duration | Easing | Reduced-motion fallback) sesuai sub-skill `frontend` Phase 3; pastikan tidak ada animasi frekuensi tinggi/loop/bounce.
- [ ] Step 3: Rubrik `review-animations` (Emil) dijalankan; perbaiki temuan. `prefers-reduced-motion` = kill semua transform.

### Task 17: Verification, review, checkpoint

- [ ] Step 1: `npm run check` + `npx vitest run` + `npm run build` — expected PASS semua.
- [ ] Step 2: impeccable detect loop: `npx impeccable detect --json <semua file UI baru/berubah>` — exit 0 (temuan asal kanvas = Conflict protocol; jangan waive diam-diam; maks 5 ronde).
- [ ] Step 3: Render check penuh via playwright-cli (375/768/1280; dark+light; halaman: home, katalog(+filter), detail, koleksi×1, baca index+artikel, arcade hub+1 game, tentang, 404; reduced motion). Fidelity vs kanvas per screen (screenshot bila bisa).
- [ ] Step 4: Stress `break-ui`: nama/deskripsi panjang, query aneh, filter kosong, storage diblokir, zoom teks — fix yang tidak mengubah desain.
- [ ] Step 5: Reviewer read-only subagent (wajib, aturan project) — review seluruh diff fase FE; jalan reviewer = temuan bernomor; perbaiki temuan kode, laporkan yang lain.
- [ ] Step 6: Delivery Gate Anti-Slop (format persis skill antislop) — tanpa FAIL.
- [ ] Step 7: Update `CHECKPOINT.md` (fase FE: status, bukti verifikasi, risiko, next action) + Final Report (format sub-skill frontend) + tawarkan checkpoint commit/tag `stable-YYYY-MM-DD-vN` ke user.

---

## Self-Review (dijalankan saat menulis plan)

- **Spec coverage:** IA PRD §2.2 → route map semua terpetakan (termasuk `/id/404` dan redirect `/`). US-A1/A2/A3 → T4/T5/T10/T11; US-B1/B2 → T9/T15; US-C1 → T14; US-D1 → T13; US-E1/E2 → T6/T17 (skip link, keyboard, lang/hreflang). SC-4 (keyboard) & SC-8 (bilingual) masuk T17 acceptance.
- **Review Focus → test:** diakritik (T4), invalid URL (T5), empty explanation (T4+T10), tema/locale (T6/T17), game storage (T14), field kosong (T4/T11). Tidak ada yang menggantung.
- **Type consistency:** `FilterState` dipakai T4/T5/T10/T12; `Game` dipakai T4→T8/T9/T10/T11/T12/T13(relatedGames); `Lang` dipakai T3→semua; nama ikon semantik via `Icon`.
- **Proportion:** plan sengaja ringkas pada kode (signature + nilai kontrak), detail penuh pada angka yang tidak boleh ditebak (skor, durasi, breakpoint, params URL).

---

## Status eksekusi (2026-10-18, diperbarui saat berjalan)

| Task | Status | Catatan |
|---|---|---|
| 1 Scaffold | Selesai | 183 halaman build; font self-host; favicon mascot |
| 2 Tokens & typography | Selesai | Bukti: `tests/tokens.test.ts` + OCR warna render |
| 3 i18n | Selesai | Parity test; semua copy kanvas; kicker/eyebrow di-waiver formal (keputusan user) |
| 4 Data layer | Selesai | + `sortGames`; 54 test PASS |
| 5 Filter URL | Selesai | + `urut`; recover filter invalid |
| 6 Chrome | Selesai | Verifikasi playwright 375/768/1280; bug display wordmark diperbaiki |
| 7 UI components | Selesai | Button/IconButton/Chip/Badge/states |
| 8 Cards & covers | Selesai | Procedural bars/orbit/signal deterministik |
| 9 Home | Selesai | Rail = timeline; chip POPULER mengikuti kanvas; featured meta pakai platform terakhir (PDP-1) |
| 10 Catalog | Selesai | Filter panel + range slider + sort + URL sync + empty/notice; interaksi teruji |
| 11 Detail | Selesai | 42 halaman; h2 TERKAIT diperbaiki (heading skip); fakta + provenance |
| 12 Collections | Selesai | Route path-based `/koleksi/{dimensi}/{nilai}` (bukan `?nilai=`) supaya tanpa-JS & shareable; filter bar generik sengaja tidak digandakan |
| 13 Baca | Selesai | 6 draf artikel dari ringkasan Wikipedia (status `draf`); EN = empty state; locale switch halaman ID-only → `/en/baca` |
| 14 Arcade & games | Selesai | Implementer subagent + sapuan sesi utama; 17 test game; FooterGame ditambahkan |
| 15 Search/About/404 | Selesai | Overlay Ctrl+K teruji; anchor `#metodologi/#lisensi/#status-data` ada |
| 16 Motion | Selesai | Hero reveal 400ms; reduced-motion; kontrak tabel diterapkan |
| 17 Verifikasi | Selesai | build 183 / check 0 / test 84 / link 0 missing / impeccable = waiver-only / no-JS & reduced-motion & break-ui OK; reviewer read-only: 7 temuan wajib diperbaiki & diverifikasi ulang; skala root + Astro scoping fix |

**Temuan penting selama eksekusi:**
- Bug sistematis CSS: style custom unlayered mengalahkan utility Tailwind v4 (`@layer`) → tombol kehilangan bg/ink. Diperbaiki dengan `@layer base` + `@layer components`. Ditemukan lewat temuan low-contrast impeccable.
- Wordmark ganda tampil (konflik `inline-flex` vs `hidden` non-responsive) → wrapper eksplisit.
- Locale switch halaman artikel menunjuk halaman EN yang tidak ada → override `localeSwitchHref`.
- Bump teks fungsional <11px → 11px (keputusan user); caption legal → 12px; lebar kolom baca ~80 karakter.
