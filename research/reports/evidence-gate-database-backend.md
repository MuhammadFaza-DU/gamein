# Evidence Gate: Database & Backend

Tanggal: 2026-10-19
Fase: 7 (Evidence gate database dan backend) — workflow v1 `AGENTS.md`
Keputusan scope (user, 2026-10-19): **tetap sesuai PRD**. Non-goals PRD tidak dibuka kembali.

## 1. Pertanyaan yang dijawab gate ini

1. Apakah `gamein` memerlukan **backend runtime** (server, API, function) untuk Catalog v1?
2. Apakah `gamein` memerlukan **database** untuk Catalog v1?
3. Jika tidak, apakah pendekatan static-first **terbukti** cukup pada skala 1.496 record, atau hanya diasumsikan?

Gate ini tidak membuka kembali scope produk. Fitur di luar PRD (akun, leaderboard, komentar, rating pengguna, analytics) tetap non-goal.

## 2. Metode

Tiga lapis bukti, dari yang paling murah ke paling mahal:

1. **Dokumenter** — PRD dan `AGENTS.md`: kebutuhan yang secara eksplisit menuntut atau melarang backend/database.
2. **Kode** — pembacaan `src/` untuk memastikan tidak ada jalur data runtime yang tersembunyi.
3. **Empiris** — spike build v1 di `.cache/gate/spike/` (salinan proyek dengan dataset penuh 1.496 record, template asli, tanpa mengubah `src/` atau `data/`) + pengukuran browser nyata via Playwright.

Lingkungan pengukuran: Windows, Node v24.16.0, Chrome (Playwright), build Astro 5 lokal. Angka build adalah angka mesin ini, bukan angka CI atau Netlify.

## 3. Bukti dokumenter

| Sumber | Isi | Implikasi |
|---|---|---|
| PRD §2.5 Non-Goals | "Akun, autentikasi, profil, dan sinkronisasi skor"; "Backend, database runtime, API runtime, komentar, rating pengguna, atau leaderboard global" | Tidak ada satu pun fitur yang memerlukan tulis-baca runtime |
| PRD §3.1 | "Tidak ada fitur AI saat runtime" | Tidak ada inference endpoint |
| PRD US-C1 | "Mini-game yang dirilis berjalan tanpa API runtime"; skor lokal opsional | Main tidak butuh backend |
| PRD §4.8 | Tidak ada API key di hasil build; tidak ada data pribadi pada MVP | Tidak ada alasan menyimpan state pengguna |
| PRD §4.2 | `data/games.json` read-only, diperbarui lewat pipeline | Data adalah artefak build, bukan state runtime |
| PRD §5.1 Catalog v1 | "Dataset 1.496 record, asset pipeline, optimasi image, URL dan SEO, detail yang kaya" | Semua kebutuhan v1 adalah masalah build-time |
| `AGENTS.md` project | "Static-first adalah default"; "Database dan backend hanya dibuat jika evidence gate bersama membuktikan kebutuhan" | Beban pembuktian ada pada kebutuhan backend |

Kesimpulan dokumenter: **tidak ada satu pun requirement produk yang menuntut backend atau database.** Yang ada hanya requirement yang menuntut kualitas build (payload, rute, SEO, data).

## 4. Bukti kode

Pemindaian `src/` untuk jalur data runtime:

- `fetch(`, `XMLHttpRequest`, `axios`, `WebSocket`: **0 kemunculan**.
- Satu-satunya state klien: `localStorage` (tema, best score) dan `sessionStorage` (URL katalog terakhir).
- Sumber data katalog: `import raw from '../../data/fixtures/catalog-21.json'` — resolusi saat build.
- Sumber editorial: Astro content collections (`src/content/baca/*.md`) — diproses saat build.
- Tidak ada form yang mengirim data, tidak ada endpoint, tidak ada kredensial.

Verifikasi runtime (Playwright, halaman detail v1):

| Metrik | Hasil |
|---|---|
| Total request | **8** |
| Request eksternal (di luar origin) | **0** |
| Rincian | 1 dokumen, 1 stylesheet, 3 gambar, 2 font, 1 favicon |

Artinya situs yang sudah dibangun benar-benar tidak bergantung pada server aplikasi apa pun.

## 5. Bukti empiris: build skala v1

Spike: salinan proyek di `.cache/gate/spike/`, dataset `data/games.json` (1.496 record) dipakai sebagai fixture. Template, komponen, i18n, dan layout identik dengan produksi. `sources: []` diinjeksi karena dataset penuh memang belum punya provenance (lihat §9).

### 5.1 Build

| Metrik | MVP (21 record) | v1 (1.496 record) |
|---|---|---|
| Halaman dibangun | 183 | **3.549** |
| Waktu generasi halaman | 4,59 s | **41,51 s** |
| Waktu build total (cold) | 59,7 s | **43,1 s** |
| Waktu build total (warm) | 6,4 s | **43,1 s** |
| Exit code | 0 | **0** |

Rincian halaman v1: **2.992** detail (1.496 × 2 locale), **532** koleksi, **2** katalog, **8** arcade, **8** baca, **8** beranda/tentang/404.

Catatan: build v1 warm dan cold sama-sama 43,1 s, jadi waktu build didominasi generasi halaman, bukan pipeline gambar. 3.549 halaman dalam 41,5 s berarti **~11,7 ms per halaman**. Build time **bukan** masalah pada skala v1.

### 5.2 Ukuran output

| Metrik | MVP | v1 |
|---|---|---|
| Total `dist` | 19,48 MB | **820,77 MB** |
| Total HTML | 18,36 MB | **819,23 MB** |
| Rata-rata HTML per halaman | 99,8 KB | **236,3 KB** |
| Halaman katalog | 147,9 KB | **2.803,4 KB** (gzip 148,1 KB) |
| Rata-rata halaman detail | — | **214,0 KB** (gzip 48,7 KB) |
| Beranda | 112,5 KB | **227,3 KB** |
| Halaman indeks platform | 119,3 KB | **2.465,6 KB** |
| File di `dist` | 259 | 3.622 |

### 5.3 Sumber pembengkakan (terukur, bukan dugaan)

| Komponen | Ukuran | Catatan |
|---|---|---|
| Search index tertanam | **1.553 B** (MVP) → **117.004 B** (v1, rata-rata 3.549 halaman) | Ada di **setiap** halaman publik |
| Inline SVG maskot | 17.327 B × 3 instance = **51.861 B** per halaman | Topbar desktop, topbar mobile, drawer |
| Kartu katalog | **2.525 B/kartu** | 1.496 kartu = 3,8 MB markup dalam satu halaman |

Total duplikasi terukur di `dist` v1: search index **415.245.432 B (396,0 MiB)** + maskot **184.054.689 B (175,5 MiB)** = **571,5 MiB**, yaitu **69,6%** dari total output 820,77 MB. Dua blok yang sama persis, disalin ke 3.549 halaman.

### 5.4 Muat halaman katalog di browser

| Metrik | MVP (21 kartu) | v1 (1.496 kartu) |
|---|---|---|
| DOMContentLoaded | 57 ms | **515 ms** |
| Load | 79 ms | **699 ms** |
| Ukuran dokumen ter-decode | 147.929 B | **2.870.683 B** |
| Jumlah node DOM | 738 | **28.350** |
| Heap JS | 2,7 MB | 2,5 MB |

Catatan: pengukuran di localhost tanpa latensi jaringan, jadi angka load adalah batas bawah optimistis.

### 5.5 Latensi filter dan pencarian (SC-2: p95 ≤ 100 ms)

Debounce 150 ms dilewati saat pengukuran supaya yang terukur murni biaya pemrosesan, bukan penundaan buatan. **Catatan penting:** di pemakaian nyata, pengguna merasakan **150 ms debounce + waktu proses**, jadi latensi terasa pada skenario terburuk ±254 ms, bukan 104 ms.

| Query | Hasil | Median | p95 |
|---|---|---|---|
| kosong (render ulang 1.496) | 1.496 | 89,8 ms | **104,3 ms** |
| `a` | 1.138 | 75,0 ms | 89,3 ms |
| `mar` | 74 | 17,4 ms | 34,8 ms |
| `mario` | 67 | 23,5 ms | 24,9 ms |
| `space` | 9 | 21,5 ms | 29,5 ms |
| `zzzzz` | 0 | 16,8 ms | 21,0 ms |

Kontrol pada build MVP (21 kartu): p95 **1,0–2,5 ms**. Toggle facet v1: 13,0–16,3 ms. Ganti urutan: 18,7 ms.

### 5.6 Dekomposisi biaya (kenapa lambat)

| Operasi terisolasi | Waktu |
|---|---|
| Filter 1.496 record (tanpa DOM) | 0,1 ms |
| Filter + sort | 1,3 ms |
| Filter + sort + pindah 1.496 node di grid live | 5,0 ms |
| Pindah 1.496 node saja | 3,5 ms |
| Update state 262 tombol facet | 0,2 ms |
| **`applyState()` penuh (terukur end-to-end)** | **89,8 ms median** |

Temuan penting: **tidak ada satu loop panas**. Biaya komputasi (filter, sort, pencarian) praktis nol. Sisa ±80 ms berasal dari pekerjaan render/layout untuk **1.496 kartu sekaligus** di grid live. Ini bertambah seiring jumlah kartu yang dirender, bukan seiring jumlah record di dataset.

Konsekuensi: **backend tidak akan memperbaiki latensi ini.** Memindahkan query ke server hanya memindahkan 0,1 ms kerja komputasi; 80 ms tetap terjadi di browser saat merender hasil. Yang memperbaikinya adalah membatasi jumlah kartu yang dirender.

## 6. Analisis: apakah database/backend menyelesaikan masalah yang terukur?

| Masalah terukur | Apakah DB/backend menyelesaikannya? | Alasan |
|---|---|---|
| Katalog 2,8 MB / 28.350 node | **Tidak** | Ini masalah render. Pagination statis menyelesaikannya; query server tidak mengurangi node DOM. |
| Filter p95 104 ms | **Tidak** | 0,1 ms di antaranya komputasi. Sisanya render. |
| Output 820 MB | **Tidak** | Duplikasi search index + SVG di setiap halaman. Ini keputusan build. |
| Build 41,5 s | **Tidak relevan** | Sudah cepat; DB tidak mempercepat build statis. |
| Data diperbarui | **Tidak** | Dataset read-only dan reproducible lewat pipeline Phase 0. Tidak ada jalur tulis runtime. |
| Editorial | **Tidak** | 6 draf markdown, target 42 tulisan. Content collections build-time cukup. |
| Skor game | **Tidak** | `localStorage`, dan PRD menyatakan skor lokal opsional tanpa akun. |
| Provenance hilang (0/1.496) | **Tidak** | Masalah pipeline data, bukan penyimpanan. |
| Halaman platform tipis (125 nilai ≤2 record) | **Tidak** | Masalah IA/SEO; butuh keputusan kebijakan, bukan DB. |

Satu-satunya hal yang benar-benar menuntut backend adalah fitur yang sudah dinyatakan non-goal. Tidak ada bukti yang membenarkan penambahan runtime server.

## 7. Matriks alternatif

| Opsi | Biaya Rp0 | Kompleksitas operasional | Menyelesaikan masalah terukur? | Verdict |
|---|---|---|---|---|
| **Static-first + perbaikan build** (pagination, search index terpisah, dedupe SVG) | Ya — Netlify static | Rendah: satu artefak, tanpa secret, tanpa runtime | Ya, untuk semua temuan §5 | **Dipilih** |
| Static + search service pihak ketiga | Tergantung free tier, menambah vendor | Sedang: kunci API, kuota, privacy disclosure | Tidak perlu: pencarian 0,1 ms | Ditolak |
| Database + API (Postgres/Supabase + endpoint) | Free tier ada, tapi menambah dependency eksternal | Tinggi: schema, migrasi, RLS, secret, monitoring | Tidak | Ditolak |
| Headless CMS untuk Baca | Free tier ada | Sedang: alur editorial baru, webhook rebuild | Tidak: 42 tulisan bisa markdown | Ditolak |
| Netlify Functions untuk pencarian | Ya (kuota gratis) | Sedang: cold start, duplikasi logika | Tidak | Ditolak |

## 8. Rekomendasi

**Tidak membuat database. Tidak membuat backend. Catalog v1 tetap static-first.**

Namun static-first **belum siap rilis** apa adanya. Empat perbaikan berikut adalah pekerjaan build-time, bukan alasan menambah backend:

1. **Batasi kartu yang dirender** di halaman katalog (pagination atau load-more). Ini juga sudah diwajibkan PRD §4.5. Target: p95 kembali ke kisaran 1–5 ms, node DOM turun dari 28.350 ke ±1.000.
2. **Pisahkan search index** menjadi file JSON yang diambil sekali saat overlay pertama dibuka. Terukur: 117.004 B per halaman × 3.549 halaman = **415.245.432 B (396,0 MiB)** dari total `dist`. Ini duplikasi paling mahal.
3. **Hilangkan duplikasi maskot SVG** (satu `<symbol>` sprite atau `<img>`). Terukur: 51.861 B per halaman × 3.549 halaman = **184.054.689 B (175,5 MiB)**.
4. **Putuskan kebijakan halaman platform tipis**: 224 nilai, 125 di antaranya ≤2 record (250 halaman × 2 locale). Opsi: `noindex`, gabung ke halaman platform induk, atau batas minimum record untuk route koleksi.

Proyeksi setelah perbaikan 2 dan 3 (aritmetika, **bukan** hasil ukur): halaman detail 214,0 → **±49 KB**; `dist` 820,77 → **±249 MiB**; pagination (perbaikan 1) menurunkan lagi halaman katalog dan koleksi di atas itu. Angka final baru boleh diklaim setelah diukur ulang.

## 9. Temuan sampingan: blocker data readiness Catalog v1

Bukan subjek gate ini, tetapi ditemukan saat mengambil bukti dan **menghalangi Catalog v1**:

| Temuan | Angka |
|---|---|
| Record dengan field `sources` | **0 dari 1.496** (fixture: 21/21) |
| Deskripsi < 20 karakter | **667** (mis. "1971 video game") |
| Deskripsi ≥ 100 karakter | **2** |
| Record tanpa tema | 1.042 |
| Record tanpa genre | 40 |

SC-6 PRD ("setiap record pada slice memiliki daftar sumber") saat ini hanya terpenuhi untuk fixture 21 record. "Detail yang kaya" (PRD §5.1) belum punya bahan. Ini masalah pipeline dan kurasi data, bukan penyimpanan — jadi **gate terpisah**, sesuai keputusan user 2026-10-19.

## 10. Kondisi yang akan memaksa backend di masa depan (bukan fitur sekarang)

Dicatat sebagai pemicu, bukan rencana:

- Skor atau progres yang harus sinkron antar perangkat.
- Konten yang harus berubah tanpa rebuild.
- Pencarian yang harus mencakup korpus di luar build (mis. indexing eksternal).
- Kebutuhan menulis dari klien (komentar, rating, submission).

Selama empat hal itu tetap non-goal, static-first tetap cukup.

## 11. Yang belum terverifikasi (jujur)

- **Angka build bukan angka Netlify.** 41,5 s diukur di mesin lokal. Build CI Netlify bisa berbeda.
- **Kuota Netlify free tier 2026 belum pasti.** Sumber saling bertentangan: sebagian menyebut 300 build minutes + 100 GB bandwidth, sebagian menyebut model 300 credits/bulan (≈ 15 GB atau ±20 deploy). **Belum dipakai sebagai dasar keputusan apa pun.** Wajib diverifikasi dari dokumentasi resmi sebelum fase deploy.
- **Core Web Vitals belum diukur.** Tidak ada Lighthouse/CWV run; angkanya baru ukuran byte dan waktu lokal.
- **Pengukuran filter memakai Chrome desktop** di mesin ini. Perangkat kelas bawah akan lebih lambat; arah kesimpulan tidak berubah karena biayanya render-bound.
- **Spike memakai 21 thumbnail yang ada.** v1 dengan 1.496 aset gambar belum diukur; itu urusan asset pipeline, bukan gate ini.
- **Tidak ada uji beban trafik.** Static hosting menyerahkan ini ke CDN; tidak diukur.

## 12. Reproduksi

Semua skrip pengukuran ada di `.cache/gate/` (gitignored):

| File | Fungsi |
|---|---|
| `make-spike-data.mjs` | Menyiapkan dataset 1.496 record untuk spike |
| `measure-base.mjs`, `measure-parts.mjs`, `measure-svg.mjs` | Ukuran baseline MVP |
| `measure-data.mjs` | Statistik dataset dan proyeksi halaman |
| `measure-spike.mjs` | Ukuran output build v1 |
| `measure-collections.mjs` | Sebaran nilai koleksi dan halaman tipis |
| `measure-filter.js` | Latensi filter v1 di browser |
| `measure-filter-21.js` | Kontrol latensi pada 21 kartu |
| `measure-attribution.js`, `measure-attribution2.js` | Dekomposisi biaya |
| `measure-requests.js` | Verifikasi nol request eksternal |
| `measure-duplication.mjs` | Ukuran duplikasi search index + maskot di seluruh `dist` |

Langkah reproduksi:

```powershell
node .cache/gate/make-spike-data.mjs
cd .cache/gate/spike
node ../../../node_modules/astro/astro.js build
cd ../../..
node .cache/gate/measure-spike.mjs
# server: node ../../../node_modules/astro/astro.js preview --port 4399
playwright-cli open --browser=chrome
playwright-cli --raw run-code --filename=.cache/gate/measure-filter.js
```
