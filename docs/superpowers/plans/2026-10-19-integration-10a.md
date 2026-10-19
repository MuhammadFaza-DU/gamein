# Integrasi 10a — Ringkasan Wikipedia + atribusi CC BY-SA + penyembunyian dimensi tema

Status: **SELESAI DIEKSEKUSI 2026-10-19.** Semua tugas T1-T7 dikerjakan dan diverifikasi.
Tanggal: 2026-10-19 (v3, status akhir)
Plan v1: versi sebelumnya salah hitung (klaim "6 titik" dan "7 dari 10 tema beririsan dengan genre"). Koreksi ada di §3.
Plan v2: menambahkan 10 keputusan user.
Prasyarat selesai: data readiness gate (`stable-2026-10-19-v2`), evidence gate DB/BE (tidak perlu DB/BE).

## 0. Hasil eksekusi (ringkasan terukur)

| Item | Hasil |
|---|---|
| Ringkasan di dataset | 1.494 record; **en 1.490**, **id 618** (sebelumnya hanya satu bahasa) |
| Ringkasan ditolak guard kualitas | **13** (lead terpotong / vandalisme) |
| Ringkasan dipotong & ditandai | **416** (`truncated: true`) |
| Fixture 21 | 20 ber-summary (en), **14 punya id**; 1 tanpa (`snake`) |
| Test Python | **159 lulus** (sebelumnya 130; +14 exporter, +15 guard kualitas) |
| Test vitest | **129 lulus** (sebelumnya 113) |
| `npm run check` | 0 error / 0 warning / 0 hint |
| Build | **182 file HTML** (sebelumnya 194; 14 halaman tema hilang, +2 halaman lisensi) |
| Hash dataset | `data/enriched/games.json` **4,55 MB** `80590A96…` (sebelumnya 3,84 MB) |
| Hash fixture | `data/fixtures/catalog-21.json` **0,07 MB** `0DBF8976…` |
| Hash dataset | `data/enriched/games.json` **4,55 MB** `80590A96…` (sebelumnya 3,84 MB `36085B55…`) — bertambah karena ringkasan `id` + flag `truncated` |
| Hash fixture | `data/fixtures/catalog-21.json` **0,07 MB** `0DBF8976…` |
| Hash fixture | `data/fixtures/catalog-21.json` **0,07 MB** `082EDF7E…` |
| Determinisme | 2 build berturut-turut → **byte-identik** (182 file, hash `b6688a39…`) |
| Anti-Slop | 0 anti-pattern; 3 advisory **sudah ada sebelumnya** (diverifikasi lewat `git stash`) |
| Kontras atribusi | **17,58:1** (gelap) / **16,98:1** (terang) — ambang 4,5:1 |
| Route `/koleksi/tema/*` | **404** (terverifikasi) |
| `?t=Sci-Fi` | diabaikan; 21 game tetap tampil |

**Cacat yang ditemukan & diperbaiki saat verifikasi visual:** keterangan cover di halaman detail bertabrakan dengan tombol "Baca konteks" pada lebar 390px (kotak 517-555 vs tombol 496-547). Diperbaiki dengan memindahkan keterangan ke dalam alur konten di mobile (`md:hidden` + `md:block`).

**Deviasi yang perlu diketahui user:** untuk `snake` (tanpa ringkasan) section "TENTANG GAME" berisi `description`
tanpa atribusi CC BY-SA (sesuai keputusan user). Teksnya sama dengan yang tampil di hero, jadi ada duplikasi visual.


## 1. Tujuan

1. Teks ringkasan Wikipedia yang sudah ada di dataset tampil di halaman detail, dengan atribusi
   CC BY-SA 4.0 per record.
2. Dimensi tema dihapus dari UI (data tetap), karena labelnya bertumpang tindih dengan genre.
3. Halaman kebijakan lisensi tersedia sebelum rilis publik.

Ruang lingkup tetap fixture 21 record. Pergantian ke 1.496 record adalah 10b.

## 2. Keputusan user (dikunci)

| # | Pertanyaan | Jawaban |
|---|---|---|
| 1 | Penempatan ringkasan | **Ya** — pakai section "TENTANG GAME" yang sudah ada |
| 2 | Cakupan hapus tema | **Ya** — hapus dari tampilan **termasuk** route `/koleksi/tema/*` dan parameter `?t=` |
| 3 | Halaman `/tentang/lisensi` | **Ya** — dikerjakan di 10a, **termasuk** disclaimer lisensi cover |
| 4 | Pemotongan ringkasan | **Flag presisi di data** — tambah `truncated` per ringkasan, regenerasi dari cache offline |
| 5 | Record tanpa ringkasan (Snake) | Tampilkan `description`, **tanpa** atribusi CC BY-SA |
| 6 | Urutan konten | Ringkasan Wikipedia dulu, artikel Baca setelahnya |
| 7 | Verifikasi visual | Dev server lokal + screenshot (playwright-cli), desktop + mobile |
| 8 | Bahasa ringkasan | **Simpan dua bahasa** (`en` + `id`) — teks asli Wikipedia, bukan terjemahan mesin |
| 9 | Tampilan dua bahasa | **Satu bahasa per halaman** — `/id/` pakai ringkasan `id` bila ada, fallback `en` + label jujur |
| 10 | Urutan kerja | **10a dulu**, plan game setelahnya |

**Konsekuensi keputusan 8-9:** schema record berubah dari `summary`/`summaryLang`/`summarySource`
tunggal menjadi objek per bahasa. Data `data/enriched/games.json` **diregenerasi** dari cache
offline (tanpa jaringan), hash berubah, laporan readiness dijalankan ulang. Ini disetujui user
lewat keputusan 4 dan 8.

## 3. Koreksi fakta (menggantikan plan v1)

### 3.1 Koreksi klaim saya sendiri

Di percakapan saya sempat menyatakan "7 dari 10 label tema sudah jadi genre". **Itu salah.**
Hasil pengukuran ulang atas `data/enriched/games.json`:

| Fakta | Angka |
|---|---|
| Genre unik | 19 |
| Tema unik | 10 |
| Label ada di genre **dan** tema | **2** (`Horror`, `Sports`) |
| Tema yang tidak ada di kosakata genre | **8** (`Sci-Fi` 209, `Inclusive` 62, `Fantasy` 49, `Historical` 38, `Military` 22, `Mystery` 8, `Comedy` 3, `Superhero` 1) |
| Record tanpa tema | **1.042** dari 1.496 |

Kesimpulan yang tetap berlaku: tema tidak layak jadi dimensi filter terpisah — bukan karena
"duplikat genre", tetapi karena **1.042 record kosong** dan labelnya **tidak konsisten**
(`Inclusive` bukan genre, sementara `Sci-Fi`/`Fantasy` adalah wilayah genre).

### 3.2 Koreksi jumlah titik hapus

Plan v1 menyebut 6 titik. Setelah penelusuran penuh: **14 file**. Rincian di §4.

## 4. Inventaris permukaan tema (terverifikasi, bukan perkiraan)

| # | File | Baris | Wujud |
|---|---|---|---|
| 1 | `src/components/catalog/FilterPanel.astro` | 3, 82-96 | Grup filter "TEMA" di panel |
| 2 | `src/components/catalog/FilterBar.astro` | 57-59 | Chip "TEMA" (filter bar) |
| 3 | `src/pages/[lang]/katalog/[slug].astro` | 51 | Meta cell "TEMA" (4 kolom → 3) |
| 4 | `src/components/catalog/CatalogView.astro` | 46, 51, 53, 263, 364, 462, 680 | Facet config, label, chip aktif, facet klien, pencocokan index, label chip, peta grup |
| 5 | `src/pages/catalog-index.json.ts` | 20 | Field `t: game.themes` di index klien |
| 6 | `src/lib/collections.ts` | 6, 122-129 | `DIMENSIONS` + saran "genre → tema" |
| 7 | `src/lib/paths.ts` | 8, 18 | `NavKey 'themes'` + segmen `koleksi/tema` |
| 8 | `src/components/chrome/Footer.astro` | 23 | Link footer "Tema" |
| 9 | `src/components/chrome/Sidebar.astro` | 26 | Link sidebar + count |
| 10 | `src/components/chrome/MobileDrawer.astro` | 23 | Link drawer + count |
| 11 | `src/components/chrome/TopBar.astro` | 24 | Daftar key active-state |
| 12 | `src/components/chrome/MobileBottomNav.astro` | 20 | Daftar key active-state |
| 13 | `src/components/eve/CollectionView.astro` | 92 | Pemetaan dimensi → key nav |
| 14 | `src/lib/catalog.ts` | 145 | `visibleDetailFields` masih menambahkan `themes` |
| 15 | `src/lib/filter-url.ts` | 6 | Pemetaan `themes: 't'` (dihapus bila asumsi §2 disetujui) |

**Key i18n yang dihapus (9, dari `id.ts` dan `en.ts` sekaligus):**
`nav.themes`, `footer.themes`, `catalog.chipTheme`, `catalog.activeTheme`,
`catalog.themeUnrecorded`, `catalog.panelGroupTheme`, `catalog.dimensionTema`,
`catalog.subTema`, `detail.theme`.

**Dampak terukur ke build:** `dist` sekarang berisi **194 file HTML** (build melaporkan 193
halaman; selisih 1 = `404.html`). Di bawah `koleksi/tema` ada **14 file HTML**
(2 bahasa × 7). Setelah T5: **179 halaman** / **180 file HTML**.

## 5. Rencana kerja (TDD, berurutan)

### T1 — Ekspor ringkasan ke fixture (script, bukan edit tangan)

- `research/export_fixture.py`: baca `data/fixtures/catalog-21.json` + `data/enriched/games.json`;
  salin **hanya** `summary`, `summaryLang`, `summarySource` untuk record yang punya.
- Guard: menolak slug/ID fixture yang tidak ada di enriched; menolak ringkasan tanpa
  `summarySource.license == "CC BY-SA 4.0"`; menolak URL di luar `https://(en|id).wikipedia.org/`.
- Idempoten (run kedua byte identik), tidak menambah/menghapus record, tidak menyentuh field lain.
- Test: `research/tests/test_export_fixture.py` (idempoten, guard slug asing, guard lisensi,
  guard URL, 20 record terisi, field lain utuh).
- Output: `data/fixtures/catalog-21.json` — 21 record, **20 dengan ringkasan** (Snake tidak punya).

### T2 — Tipe data

- `src/lib/catalog.ts`:
  - `Game`: `summary?: string`, `summaryLang?: string`,
    `summarySource?: { title, url, lang, license, retrievedAt }`.
  - `SourceRef`: `retrievalMode?: string`, `license?: string`, `note?: string`.
- Test: setiap record fixture yang punya `summary` juga punya `summarySource` lengkap, lisensi
  `CC BY-SA 4.0`, dan URL wikipedia; jumlah record tetap 21.

### T3 — Render ringkasan + atribusi

- `[slug].astro`: section "TENTANG GAME" muncul bila `summary` **atau** `primaryPost` ada
  (sekarang hanya bila `primaryPost`).
- Ringkasan dirender apa adanya (tidak diterjemahkan), hero tetap memakai `description` pendek.
- Atribusi **hanya** dirender bila `summarySource` ada:
  `Sumber: Wikipedia (CC BY-SA 4.0) — <judul artikel>` (tautan `target="_blank" rel="noopener"`)
  + tanggal ambil.
- Record tanpa ringkasan (Snake): tampilkan `description`, **tanpa** atribusi CC BY-SA
  (teks itu berasal dari Wikidata/CC0 — jangan salah atribusi).
- i18n key baru di `id.ts` + `en.ts` (paritas): `detail.summaryLabel`, `detail.attribution`,
  `detail.attributionLicense`, `detail.retrievedAt`, `detail.summaryMissing`.

### T4 — Label provenance per sumber

- `detail.offlineSnapshot` sekarang di-hardcode untuk **semua** sumber. Diganti label dari
  `source.retrievalMode`: `live` → "live · {tanggal}", `offline-snapshot` → "offline snapshot · {tanggal}".
- Logika dipisah ke `src/lib/provenance-label.ts` agar bisa diuji tanpa Astro.
- i18n: `detail.sourceLive`, `detail.sourceSnapshot`.
- Test: `tests/provenance-label.test.ts`.

### T5 — Hapus dimensi tema dari UI (sesuai §2 dan §4)

Ikuti tabel §4 baris 1-15. Urutan aman (test hijau di tiap langkah):

1. `paths.ts` — hapus `NavKey 'themes'` + segmen; update pemakai di Footer, Sidebar,
   MobileDrawer, TopBar, MobileBottomNav, CollectionView.
2. `collections.ts` — `DIMENSIONS` tanpa `'tema'`; `nextSuggestion('genre')` → `{ kind: 'catalog' }`;
   hapus cabang `dimension === 'tema'`.
3. `FilterPanel.astro` + `FilterBar.astro` — hapus grup/chip tema.
4. `CatalogView.astro` — hapus `facets.t`, `themeUnrecorded`, `activeTheme`, facet klien tema,
   cabang `group === 'theme'`, label chip tema.
5. `catalog-index.json.ts` — hapus `t`; `CatalogView` pencocokan tidak lagi mengirim `themes`.
6. `filter-url.ts` — hapus `themes: 't'` (bila asumsi §2 disetujui).
7. `[slug].astro` + `catalog.ts:145` — hapus meta cell dan entri `visibleDetailFields`.
8. i18n — hapus 9 key tema dari kedua bahasa.
9. Test: sesuaikan `tests/catalog.test.ts:138` (visibleDetailFields), hapus kasus `t` di
   `tests/filter-url.test.ts`; tambah test `DIMENSIONS` tidak memuat `tema` dan
   `nextSuggestion('genre')` tidak menunjuk dimensi tema.

**Yang sengaja TIDAK diubah:** field `themes` di data, `computeFacets().themes`,
`filterGames()` dukungan tema, `THEME_UNRECORDED` di `filter-types.ts`, serta test level library
untuk tema. Library tetap mendukung tema; UI tidak memakainya. Ini menjaga jalur hidupkan ulang
taksonomi tema nanti tanpa migrasi data.

### T6 — Halaman kebijakan lisensi

- `src/pages/[lang]/tentang/lisensi.astro` + key i18n: menyatakan bagian mana CC BY-SA 4.0
  (ringkasan Wikipedia), mana CC0 (metadata Wikidata), dan cara atribusi.
- Tautan dari baris atribusi (T3) dan dari footer (`footer.license` sudah ada key-nya — cek target).

### T7 — Verifikasi

| Pemeriksaan | Target |
|---|---|
| `python -m unittest discover -s research/tests -t .` | lulus semua (130 + test baru T1) |
| `npx vitest run` | lulus semua (113 + test baru, dikurangi kasus tema yang dihapus) |
| `npm run check` | 0 error / 0 warning / 0 hint |
| `npm run build` | sukses; **catat jumlah halaman** (sebelum: 193; perkiraan setelah: 179) |
| `dist` | tidak ada lagi direktori `koleksi/tema` |
| Render check | `/id/katalog/tennis-for-two` (ringkasan + atribusi) dan `/id/katalog/snake` (tanpa ringkasan, tanpa atribusi CC BY-SA); desktop + mobile |
| Navigasi | tidak ada link "Tema" di sidebar, drawer, footer, filter bar |
| Aksesibilitas | atribusi berupa tautan nyata; kontras teks atribusi ≥ 4.5:1 |
| Anti-Slop Gate | PASS |

## 6. Non-goals 10a

- Tidak mengganti sumber data ke 1.496 record (itu 10b).
- Tidak mengubah `data/games.json`, `data/corrected/`, `data/enriched/` (hanya dibaca).
- Tidak menggabungkan tema ke kosakata genre (mengubah klasifikasi 1.496 record, butuh bukti sumber).
- Tidak membuat DB/Back End (sudah diputuskan tidak perlu).
- Tidak menerjemahkan teks Wikipedia.
- Tidak mengerjakan ulang mini-game.

## 7. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Salah atribusi (teks CC0 diberi label CC BY-SA) | Atribusi hanya bila `summarySource` ada; test khusus record Snake |
| Fixture berubah tanpa jejak | Ekspor lewat script + test idempoten |
| Route tema dihapus padahal masih dibutuhkan | Asumsi §2 dikonfirmasi sebelum eksekusi |
| `?t=` lama membingungkan | Parameter ikut dihapus, bukan dibiarkan setengah hidup |
| i18n id/en tidak sinkron | `tests/i18n.test.ts` menegakkan paritas key |
| Section "TENTANG GAME" jadi panjang | Ringkasan di section sendiri; hero tetap `description` |

## 8. File yang akan disentuh

**Baru:** `research/export_fixture.py`, `research/tests/test_export_fixture.py`,
`src/lib/provenance-label.ts`, `tests/provenance-label.test.ts`,
`src/pages/[lang]/tentang/lisensi.astro`.

**Diubah:** `data/fixtures/catalog-21.json`, `src/lib/catalog.ts`, `src/lib/paths.ts`,
`src/lib/collections.ts`, `src/lib/filter-url.ts`, `src/pages/[lang]/katalog/[slug].astro`,
`src/pages/catalog-index.json.ts`, `src/components/catalog/FilterPanel.astro`,
`src/components/catalog/FilterBar.astro`, `src/components/catalog/CatalogView.astro`,
`src/components/chrome/Footer.astro`, `src/components/chrome/Sidebar.astro`,
`src/components/chrome/MobileDrawer.astro`, `src/components/chrome/TopBar.astro`,
`src/components/chrome/MobileBottomNav.astro`, `src/components/eve/CollectionView.astro`,
`src/i18n/id.ts`, `src/i18n/en.ts`, `tests/catalog.test.ts`, `tests/filter-url.test.ts`,
`CHECKPOINT.md`.

## 9. Setelah 10a

1. Tawarkan checkpoint (commit + tag `stable-2026-10-19-v3`).
2. Baru masuk **10b**: tukar `catalog.ts` → `data/enriched/games.json`, ukur build/halaman/dist,
   lalu CWV + kuota Netlify.
