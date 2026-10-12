# PRD — gamein

| | |
|---|---|
| **Versi** | 1.0 (draft) |
| **Tanggal** | 2026-10-12 |
| **Status** | Menunggu persetujuan |
| **Pemilik** | User |
| **Bentuk** | Situs web statis, multi-halaman, dua bahasa |

> **Catatan pembacaan:** bagian yang ditandai **(keputusan Agent)** adalah hal yang saya putuskan sendiri setelah kamu menyerahkan pilihan itu ke saya — bukan sesuatu yang kamu setujui. Semuanya bisa ditolak atau diubah.

---

## 1. Executive Summary

### Problem Statement

Tidak ada satu tempat ringkas untuk **memainkan game kasual sejenak**, **menjelajah katalog game**, dan **membaca tulisan tentang game** tanpa akun, tanpa iklan, dan tanpa menunggu apa pun dimuat.

### Proposed Solution

`gamein` — hub game retro-modern berbahasa Indonesia & Inggris, terdiri dari tiga pilar dalam satu situs statis:

1. **Main** — 3 mini-game orisinal (Snake, Breakout, Memory Match) yang bisa langsung dimainkan di browser, dengan skor terbaik tersimpan lokal.
2. **Jelajah** — katalog **1.496 game nyata** (1952–2026) dengan pencarian, filter genre/platform/tahun/tema, dan satu halaman detail per game.
3. **Baca** — 30 review editorial berskor + 12 artikel panjang.

Seluruhnya berjalan tanpa server, tanpa login, dan tanpa API key — bisa dibuka siapa pun, di mana pun.

### Success Criteria

Ukuran keberhasilan disesuaikan dengan apa yang kamu sebut sebagai sukses: **"tampilan keren & rapi"**. Karena itu kriteria di bawah ini menekankan kualitas tampilan dan ketahanan, bukan jumlah pengguna.

| # | Kriteria | Target terukur |
|---|---|---|
| SC-1 | Kualitas tampilan (ukuran utama) | Kamu menyatakan grid katalog — yang mencampur artwork asli dan cover buatan — **terbaca sebagai satu sistem yang rapi**, tanpa satu pun kartu terlihat "rusak" atau "seperti template AI" |
| SC-2 | Kelengkapan katalog | 1.496/1.496 game punya cover, halaman detail, dan slug unik yang bisa dibuka |
| SC-3 | Kinerja | Lighthouse **Performance ≥ 95** pada halaman Beranda, Katalog, Detail game, dan Arcade (mobile & desktop, throttled) |
| SC-4 | Aksesibilitas | Lighthouse **Accessibility = 100** di semua tipe halaman; seluruh mini-game dapat dimainkan **hanya dengan keyboard** |
| SC-5 | Responsivitas interaksi | Filter + pencarian katalog merespons **< 100 ms** setelah data termuat (tanpa reload) |
| SC-6 | Mini-game | 3/3 mini-game berjalan **60 fps** di perangkat kelas menengah, dengan kontrol touch **dan** keyboard |
| SC-7 | Statis & mandiri | 0 permintaan API saat runtime; seluruh situs berfungsi tanpa backend |
| SC-8 | Dua bahasa | **MVP:** 100% string antarmuka tersedia dalam **ID dan EN**, rute berprefiks untuk keduanya. **v1.1:** seluruh konten editorial (30 review + 12 artikel) juga tersedia di kedua bahasa |

### Non-Goals (eksplisit: tidak dibangun)

- **Tanpa login/akun** — tidak ada autentikasi, tidak ada profil pengguna.
- **Tanpa backend/database** — tidak ada server, tidak ada API, tidak ada penyimpanan terpusat.
- **Tanpa leaderboard global** — skor hanya tersimpan di perangkat masing-masing.
- **Tanpa monetisasi** — tidak ada iklan, langganan, atau transaksi.
- **Tanpa game pihak ketiga yang di-embed** — katalog bersifat *informasi*, bukan *hosting* game orang lain. Hanya 3 mini-game buatan sendiri yang benar-benar bisa dimainkan.
- **Tanpa unggah konten pengguna** — tidak ada komentar, rating, atau kiriman dari pengunjung.

### Anti-Goals (kegagalan meski secara teknis "jalan")

- Grid katalog terlihat seperti dua situs berbeda yang ditempel jadi satu (artwork asli vs cover buatan tidak nyambung).
- Terasa seperti template AI generik: gradien ungu-biru, kartu serba rounded, ikon stok.
- Situs berat: katalog 1.496 game membuat halaman lemot atau gambar membanjiri koneksi.
- Mini-game terasa seperti demo teknis, bukan sesuatu yang mau dimainkan dua kali.

---

## 2. User Experience & Functionality

### 2.1 Personas

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Pemain singkat** (utama) | Punya 2–5 menit luang, ingin langsung main tanpa baca apa pun | Mini-game yang mulai dalam 1 klik, kontrol jelas, skor tersimpan |
| **Penjelajah** | Suka melihat-lihat katalog dan menemukan game yang belum dikenal | Filter & pencarian cepat, kartu yang enak dipandang, detail informatif |
| **Pembaca** | Datang untuk opini/tulisan, bukan main | Review berskor dengan pro/kontra, artikel yang enak dibaca |
| **Pemilik** (kamu) | Ingin project web yang bisa dibanggakan dan terlihat rapi | Konsistensi visual, kode bersih, mudah diperbarui |

### 2.2 Arsitektur Informasi (peta halaman)

```
/                          Beranda — hero + game unggulan yang langsung bisa dimainkan
/arcade                    Daftar 3 mini-game
/arcade/snake              Snake (playable)
/arcade/breakout           Breakout (playable)
/arcade/memory             Memory Match (playable)
/katalog                   Katalog 1.496 game + pencarian + filter
/katalog/[slug]            1.496 halaman detail game
/review                    Daftar 30 review
/review/[slug]             30 halaman review
/artikel                   Daftar 12 artikel
/artikel/[slug]            12 halaman artikel
/tentang                   Tentang gamein + sumber data & lisensi
/kontak                    Kontak
/404                       Halaman tidak ditemukan
```

Setiap rute tersedia dalam dua bahasa: `/id/...` dan `/en/...`.

> **Diputuskan:** bahasa default **selalu berprefiks** — `/id/katalog` dan `/en/katalog`. URL `/` mengalihkan ke `/id/`. `hreflang` timbal balik: `id`, `en`, dan `x-default`. Tidak ada URL tanpa prefiks, sehingga canonical tidak pernah ambigu.

**Perkiraan total halaman ter-generate:** ±1.550 rute × 2 bahasa ≈ **±3.100 halaman statis**.

### 2.3 User Stories & Acceptance Criteria

#### A. Mini-game

**US-A1** — Sebagai pemain singkat, saya ingin bisa mulai main dalam satu klik dari beranda, supaya saya tidak perlu mencari-cari.

- AC: Beranda menampilkan satu game unggulan yang bisa dimainkan **langsung di beranda** (bukan sekadar gambar + tombol).
- AC: Game di beranda memuat dan siap dimainkan dalam **< 1,5 s** setelah halaman siap.
- AC: Ada tombol "layar penuh" dan tombol "ganti game" tanpa berpindah halaman.

**US-A2** — Sebagai pemain, saya ingin kontrol yang jelas di HP maupun desktop.

- AC: **Snake** — swipe (touch) dan tombol panah / WASD (keyboard).
- AC: **Breakout** — drag/geser paddle di layar sentuh, panah kiri-kanan atau mouse di desktop.
- AC: **Memory Match** — tap/klik dua kartu untuk mencocokkan.
- AC: Setiap game menampilkan petunjuk kontrol singkat sebelum sesi pertama.
- AC: Tombol **Pause** tersedia di ketiga game dan bisa dijangkau keyboard (`Esc` atau `P`).

**US-A3** — Sebagai pemain, saya ingin tahu apakah saya memecahkan rekor saya sendiri.

- AC: Skor terbaik per game disimpan di browser (`localStorage`) dan ditampilkan di kartu game serta di akhir sesi.
- AC: Saat rekor baru tercapai, muncul perayaan singkat yang tidak menghalangi permainan.
- AC: Ada tombol "reset rekor" per game.
- AC: Bila `localStorage` tidak tersedia (mode privat), game tetap berjalan dan situs memberi tahu dengan sopan bahwa skor tidak akan tersimpan.

**US-A4** — Sebagai pemain, saya ingin permainan berhenti dengan sopan.

- AC: Game **pause otomatis** saat tab kehilangan fokus atau game keluar dari layar.
- AC: Animasi dihormati: bila pengguna mengaktifkan `prefers-reduced-motion`, efek getar/kilat dikurangi.

#### B. Katalog

**US-B1** — Sebagai penjelajah, saya ingin menjelajahi 1.496 game dengan cepat.

- AC: Grid kartu menampilkan: cover, judul, tahun, genre utama, dan penanda platform.
- AC: **Filter** tersedia untuk: genre (19), tema (10), platform, dan rentang tahun.
- AC: **Pencarian judul** mencocokkan tanpa membedakan huruf besar/kecil **dan** mengabaikan diakritik (mis. "pokemon" menemukan "Pokémon"). Pencarian toleran salah ketik **bukan** syarat — dibatalkan di 5.4 karena Pagefind tidak mendukungnya.
- AC: Filter dan pencarian merespons **< 100 ms** tanpa memuat ulang halaman.
- AC: Kombinasi filter yang tidak menghasilkan apa pun menampilkan *empty state* yang menjelaskan dan menawarkan cara menghapus filter.
- AC: Filter aktif tercermin di URL (mis. `/katalog?genre=rpg&tahun=1990-1999`) sehingga bisa dibagikan dan dimuat ulang.
- AC: Daftar panjang memakai tombol **"Muat lebih banyak"** — 48 kartu per batch — dan nomor batch tercermin di URL (`?page=2`) sehingga bisa dibagikan dan dimuat ulang.
- AC: Semua kartu yang sudah dimuat adalah **tautan `<a href>` sungguhan** (bukan `div` ber-`onclick`), sehingga bisa di-crawl mesin pencari dan dijangkau keyboard. Batch pertama tetap ada di HTML hasil build meski JavaScript mati.
- AC: Ukuran batch pertama dibatasi agar halaman awal tetap ringan (anggaran di 4.8).

**US-B2** — Sebagai penjelajah, saya ingin halaman detail yang informatif.

- AC: Setiap game punya halaman di `/katalog/[slug]` dengan slug **dijamin unik** — bila judul+tahun masih bertabrakan, QID ditambahkan (mis. `sonic-the-hedgehog-1991-q37115`). Keunikan dijaga assertion saat build.
- AC: Halaman menampilkan: cover besar, judul, tahun rilis pertama, deskripsi, genre, tema, developer, publisher, platform, dan seri (bila ada).
- AC: Bila game punya review, halaman detail menautkannya. Bila tidak, bagian itu tidak ditampilkan (bukan tampil kosong).
- AC: Tersedia navigasi "game sebelumnya / berikutnya" sesuai urutan kronologis.

**US-B3** — Sebagai pengunjung, saya ingin tahu dari mana datanya.

- AC: Halaman `/tentang` mencantumkan sumber data (**Wikidata, lisensi CC0**), tanggal pengambilan, dan jumlah entri.
- AC: Ada catatan jujur bahwa atribusi studio bisa keliru karena data berasal dari suntingan sukarela.

#### C. Review & Artikel

**US-C1** — Sebagai pembaca, saya ingin review yang cepat memberi kesimpulan.

- AC: Setiap review menampilkan skor (mis. `8,5/10`), ringkasan satu paragraf, daftar **pro** dan **kontra**, lalu isi panjang.
- AC: Setiap review tertaut ke game yang dibahas di katalog.
- AC: **30 review**, tersebar merata lintas genre dan dekade.

**US-C2** — Sebagai pembaca, saya ingin artikel yang enak dibaca.

- AC: **12 artikel** panjang, dengan daftar isi otomatis dan estimasi waktu baca.
- AC: Tipografi baca: lebar baris 60–75 karakter, tinggi baris lega, kontras memenuhi WCAG AA.

#### D. Umum

**US-D1** — Sebagai pengunjung, saya ingin situs terasa cepat dan rapi di perangkat apa pun.

- AC: Tampilan diuji pada 360 px, 768 px, 1280 px, dan 1920 px tanpa scroll horizontal.
- AC: Semua gambar punya `alt` bermakna; cover dekoratif diberi `alt=""`.
- AC: Navigasi bisa dioperasikan penuh dengan keyboard, fokus terlihat jelas, ada "skip to content".
- AC: Mode terang/gelap: situs **mengikuti preferensi sistem** secara default, dengan sakelar manual yang tersimpan lokal.

**US-D2** — Sebagai pengunjung berbahasa Inggris/Indonesia.

- AC: Sakelar bahasa tersedia di header dan mempertahankan halaman yang sedang dibuka.
- AC: `<html lang>` benar, dan halaman menyediakan `hreflang` timbal balik.
- AC: Tanggal dan angka diformat sesuai lokal (mis. `12 Oktober 2026` vs `12 October 2026`).

---

## 3. AI System Requirements

**Tidak berlaku.** `gamein` tidak memuat fitur AI saat runtime: tidak ada LLM, tidak ada pencarian semantik, tidak ada rekomendasi berbasis model.

Satu-satunya penggunaan AI adalah **saat pembuatan** — Agent menulis draf 30 review dan 12 artikel, serta menyusun skrip pengambilan data. Hasilnya menjadi teks dan data statis yang diperiksa dan diedit manusia.

- **Kriteria evaluasi draf tulisan:** setiap review harus memuat minimal satu detail spesifik yang bisa diverifikasi tentang game tersebut (tahun, platform, atau mekanik khas) — bukan kalimat pemasaran umum. Draf yang gagal kriteria ini ditulis ulang.
- **Transparansi:** `/tentang` menyatakan bahwa teks editorial adalah draf yang disunting, bukan klaim jurnalistik.

---

## 4. Technical Specifications

### 4.1 Keputusan Stack **(keputusan Agent)**

Kamu menyerahkan pilihan stack ke saya. Ini pilihan saya, beserta alasannya — semuanya bisa ditolak.

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | **Astro 5** (static output) | Situs ini pada dasarnya **±3.100 halaman konten** + 3 pulau interaktif. Astro menghasilkan HTML statis tanpa JavaScript bawaan, punya *content collections* untuk review/artikel, dan **i18n routing resmi** — persis kebutuhan kita. Next.js akan mengirim JS lebih banyak untuk hasil yang sama. |
| Styling | **Tailwind CSS v4 + design token CSS custom properties** | Token memudahkan menjaga konsistensi "retro-modern" (palet, skala spasi 8 px, radius, bayangan) dan memudahkannya dipakai ulang oleh cover prosedural. |
| Mini-game | **TypeScript + Canvas 2D**, dimuat sebagai Astro island | Tidak butuh React/Vue untuk 3 game. Canvas memberi kontrol penuh atas 60 fps dan membuat game tetap ringan. |
| Pencarian | **Filter klien atas indeks JSON ringan**; **Pagefind** khusus konten editorial | Filter fakta (genre/platform/tahun) cukup di sisi klien karena data hanya ±0,6 MB. Pagefind membangun indeks pencarian statis tanpa server — tetapi ia **tidak** bisa pencarian toleran salah ketik, sehingga AC itu dibatalkan (lihat 5.4). |
| Bahasa | **Astro i18n bawaan**, rute `/id/` dan `/en/` | Default `id`; tanpa dependensi tambahan. |
| Pengujian | **Vitest** (logika murni) + **Playwright** (alur & mini-game) + **Lighthouse CI** | Logika skor, filter, dan slug adalah fungsi murni → cepat diuji. Alur katalog & kontrol game butuh browser sungguhan. |

**Ditolak secara sadar:** React/Next.js (JS berlebih untuk situs konten), Supabase/DB apa pun (melanggar non-goal), Phaser/Three.js (berlebihan untuk 3 game 2D).

### 4.2 Arsitektur

```
        ┌─────────────────────────────────────────────┐
        │  Sumber data (sekali, saat pembuatan)        │
        │  Wikidata SPARQL (CC0) → data/games.json     │
        │  Steam CDN → cover asli (opsional)           │
        └───────────────────────┬─────────────────────┘
                                │  skrip di /research (bukan runtime)
                                ▼
        ┌─────────────────────────────────────────────┐
        │  Build Astro (static)                        │
        │  content collections: review, artikel        │
        │  + generator cover prosedural                │
        │  + Pagefind index                            │
        └───────────────────────┬─────────────────────┘
                                ▼
        ┌─────────────────────────────────────────────┐
        │  Keluaran: /dist  (HTML + CSS + aset)        │
        │  Tanpa server. Tanpa API. Tanpa database.    │
        └───────────────────────┬─────────────────────┘
                                ▼
        Pengunjung ──► localStorage (rekor skor, tema, bahasa)
```

### 4.3 Model Data

Sumber: `data/games.json` — **1.496 entri, 0,57 MB (minified)**, lisensi **CC0**.

```jsonc
{
  "id": "Q37123",                          // QID Wikidata — identitas stabil
  "slug": "sonic-the-hedgehog-1991-q37123",// dijamin unik (lihat catatan di bawah)
  "name": "Sonic the Hedgehog",
  "description": "1991 video game",
  "year": 1991,
  "firstRelease": "1991-06-23",
  "genres": ["Platformer"],                // 19 nilai kanonik
  "themes": [],                            // 10 nilai kanonik; sering kosong
  "developers": ["Konami", "Sonic Team"],
  "publishers": ["Sega"],
  "platforms": ["Sega Genesis", "..."],
  "series": ["Sonic the Hedgehog"],
  "steamAppId": 12345                      // OPSIONAL — key-nya tidak ada di 736 entri
}
```

> **Penting untuk implementasi:** tidak semua field ada di setiap entri. `steamAppId`, `series`, `platforms`, `genres`, `developers`, `publishers` bisa **tidak ada key-nya sama sekali** — bukan `null`, bukan array kosong. Tipe TypeScript-nya harus opsional, dan kode wajib memakai penjagaan sebelum mengaksesnya. Hanya 8 dari 13 field yang selalu ada: `id`, `name`, `slug`, `description`, `year`, `firstRelease`, `genres`, `themes`.

**Kualitas data hasil audit (diukur langsung dari `data/games.json`, bukan asumsi):**

| Field | Ada & terisi | Catatan |
|---|---|---|
| `year`, `firstRelease`, `name`, `slug`, `description`, `themes` | 100% | `themes` terisi hanya 34% (lihat baris bawah) |
| `platforms` | 99,9% | 224 nilai unik; satu game punya 33 platform |
| `genres` | 97,3% | 19 nilai kanonik |
| `developers` | 97,7% | |
| `publishers` | 96,3% | |
| `series` | 80,1% | tidak selalu ada |
| `themes` **terisi** | **34,5%** | 980 game tidak punya tema → filter tema harus punya opsi "tidak tercatat" |
| `steamAppId` | **760 (50,8%)** | tepat sesuai rencana aset cover |
| Rentang tahun | 1952 – 2026 | |

**Kualitas deskripsi — masalah nyata yang harus disadari:**

| Ukuran | Nilai |
|---|---|
| Deskripsi yang isinya **persis** `"<tahun> video game"` | **645 (43%)** |
| Deskripsi yang **berakhiran** "video game" (termasuk varian seperti `"1958 sports video game"`) | **971 (64%)** |
| Deskripsi di bawah 60 karakter | **1.373 (91,8%)** |
| Panjang deskripsi | min 12, median **23**, maks 105 karakter |

Artinya: deskripsi dari Wikidata adalah **stub, bukan sinopsis**. Halaman detail tidak boleh mengandalkan field ini sebagai isi utama.

**Jalur perbaikan sudah diuji, bukan asumsi — dan memakai beberapa sumber.** `research/probe_wikipedia.py` dan `research/probe_sources.py` mengukur cakupan nyata pada sampel acak 120 game:

| Prioritas | Sumber | Cakupan terukur | Lisensi | Peran |
|---|---|---|---|---|
| 1 | **Wikipedia Indonesia** (idwiki) | **42%** | CC BY-SA 4.0 | Deskripsi **bahasa Indonesia asli** untuk locale `/id/`. Terverifikasi 5/5 mengembalikan teks nyata |
| 2 | **Wikipedia Inggris** (enwiki) | **99%** | CC BY-SA 4.0 | Deskripsi untuk locale `/en/`; dasar terjemahan untuk locale `/id/` |
| 3 | **Wikidata** (sudah ada) | 100% | CC0 | Cadangan terakhir; sering berupa stub |
| 4 | **Steam `short_description`** | 100% dari 760 game Steam | **Hak cipta penerbit** | **Hanya sebagai bahan rujukan menulis** — tidak pernah disalin ke situs |
| 5 | **Tulisan editorial kita** | 30 game | Milik sendiri | Deskripsi tulis sendiri untuk game yang kita review |

**Cara kerja pipeline (diputuskan):**

1. Locale `/id/` — pakai idwiki bila ada (42%); bila tidak, terjemahkan ringkasan enwiki; bila tidak ada juga, pakai deskripsi Wikidata.
2. Locale `/en/` — pakai enwiki (99%); cadangan Wikidata.
3. Setiap deskripsi yang berasal dari Wikipedia **wajib** menyertakan atribusi + tautan ke artikel sumbernya.
4. Teks dari Steam **tidak pernah disalin** — hanya dibaca sebagai konteks saat menulis deskripsi sendiri.
5. Semua pengambilan terjadi **saat build**, bukan saat runtime — tidak ada permintaan ke luar dari situs yang sudah jadi.

**Bukti hasil uji (8 game dengan deskripsi terburuk):** 7/8 berhasil, panjang 465–928 karakter, berisi tahun, pengembang, dan isi permainan yang sesungguhnya. Contoh: *"Tennis for Two is a 1958 sports video game designed by the American physicist William Higinbotham at the Brookhaven National Laboratory…"*

**Perbedaan lisensi yang wajib diperhatikan:** teks Wikipedia berlisensi **CC BY-SA 4.0**, sedangkan data katalog kita **CC0**. Karena itu atribusi per halaman bukan opsional, melainkan syarat pakai. Bila kamu ingin lisensi 100% bersih CC0, deskripsi cukup dibiarkan apa adanya — keputusan ini bisa dibalik kapan pun.

**Cacat data yang sudah diperbaiki saat riset:**

1. Label gagal ter-resolve karena item seperti Xbox 360 tidak punya label bahasa Inggris (labelnya di `mul`) → fallback bahasa `en,id,mul`, sekarang **0 label gagal**.
2. Genre tercampur tema naratif ("post-apocalyptic video game") → dipisah menjadi `genres` (permainan) dan `themes` (latar).
3. **Slug tidak unik** — ditemukan oleh builder check: 5 slug dipakai bersama oleh 10 game (`sonic-the-hedgehog-1991` dipakai 2 game, `dead-space` 2 game, `simcity` 2 game, dst). Penyebabnya pembeda tahun hanya ditambahkan saat *nama* identik, sehingga varian kapitalisasi/pungtuasi lolos, dan pasangan nama+tahun sama tetap bertabrakan. **Diperbaiki:** QID ditambahkan pada tabrakan yang tersisa → **1.496/1.496 slug unik**, diverifikasi dengan assertion di `research/fix_dataset.py`.
4. **Genre dan tema tumpang tindih** — 88 game menampilkan kata yang sama di kedua field (Horror 76, Sports 12), karena "horror"/"sports"/"racing" terdaftar di kedua tabel pemetaan. **Diperbaiki:** sebuah nilai hanya boleh ada di `themes` bila bukan `genres` → **88 → 0**.

**Cacat data yang TIDAK bisa diperbaiki otomatis (diterima & diungkap):**

- Atribusi studio bisa salah pada sebagian kecil entri. Contoh terbukti: `Q37123` (Sonic 1991) mencantumkan **Konami** sebagai developer, padahal keliru. Ini berasal dari Wikidata, bukan dari pengolahan kita. Mitigasi: catatan di `/tentang`; tidak ada perbaikan otomatis karena tidak ada sumber pembanding gratis.

### 4.4 Pipeline Aset Cover **(keputusan Agent, berdasarkan riset nyata)**

Masalah: hanya **760/1.496 (50,8%)** game yang punya Steam App ID, sehingga hanya itu yang punya sumber artwork. 736 game sisanya tidak punya halaman Steam sama sekali.

Komposisi 736 game tanpa Steam itu **tidak sesederhana "game lama"**: hanya **295** yang rilis sebelum 2003, sedangkan **441 justru rilis 2003 atau setelahnya** (eksklusif konsol/mobile, atau belum pernah masuk Steam). Sebaliknya, **134 dari 429** game pra-2003 tetap punya halaman Steam.

Strategi bertingkat, dengan angka hasil uji sampel 80 game:

| Prioritas | Sumber | Cakupan terukur | Ukuran |
|---|---|---|---|
| 1 | Steam `library_600x900.jpg` (poster portrait) | 80% | ~41 KB → WebP ~10–32 KB |
| 2 | Steam `header.jpg` (fallback) | 16% | ~30 KB |
| 3 | Steam `capsule_616x353.jpg` (fallback) | 0% (cadangan) | ~55 KB |
| 4 | **Cover prosedural buatan sendiri** | sisa | SVG/WebP, sangat kecil |

**Perhitungan ekstrapolasinya (dibuat eksplisit agar tidak salah baca):** dari 80 game Steam yang diuji, 64 memakai `library_600x900.jpg`, 13 memakai `header.jpg`, dan 3 tidak punya gambar sama sekali → **64 + 13 = 77 dari 80 = 96,2%**. Persentase ini berlaku pada **sampel 80**, bukan pada 760. Maka: 760 × 0,9625 = **~732 game memakai artwork asli**, dan 1.496 − 732 = **~764 game memakai cover prosedural**. Total aset gambar **±15 MB** setelah dikompres ke WebP 400×600.

**Aturan desain wajib** (agar grid tidak terlihat rusak):

- Semua cover dinormalkan ke **satu rasio tetap** dan melewati **bingkai yang sama** (tepi, ketebalan, sudut, baris label bawah berisi judul + tahun).
- Cover prosedural dibuat sebagai **label cartridge retro** — bahasa desain yang sengaja, bukan gambar gagal. Ia harus terbaca "memang dibuat begitu", bukan "gambarnya tidak ketemu".
- Artwork asli yang di-crop tidak boleh memotong judul atau wajah karakter secara aneh.
- Kriteria lulus: **SC-1** (penilaian kamu).

**Catatan risiko hak cipta (jujur):** artwork asli dari CDN Steam berhak cipta. Situs ini memakainya sebagai *thumbnail* untuk keperluan pengenalan/identifikasi dalam project pribadi — praktik yang lazim, tetapi tetap bukan tanpa risiko bila situs menjadi publik dan ramai. Bila kamu ingin nol risiko, satu perubahan konfigurasi (matikan sumber Steam) membuat seluruh 1.496 cover menjadi prosedural.

### 4.5 Spesifikasi Mini-game

**Aturan & angka beku (keputusan Agent)** — ditulis eksplisit supaya dua pembangun menghasilkan game yang sama, bukan interpretasi masing-masing:

| Parameter | Snake | Breakout | Memory Match |
|---|---|---|---|
| **Inti** | Ular memanjang, makan, jangan menabrak | Pantulkan bola, hancurkan bata | Balik dua kartu, cocokkan pasangan |
| **Papan** | Grid 24×24, ular mulai 3 segmen | Kanvas 4:3, bata 10 kolom × 6 baris | Grid 4×4 = 8 pasang |
| **Kecepatan** | 8 langkah/detik, **+0,5 per 5 makanan**, batas atas 16 | Bola +6% tiap bata hancur | — |
| **Dinding** | **Tidak tembus** — menabrak dinding atau diri = sesi selesai | Bola memantul di tepi | — |
| **Level** | Kecepatan naik terus (tanpa level terpisah) | **5 level**; tata letak bata bergeser tiap level | — |
| **Nyawa** | 1 | **3** | — |
| **Rumus skor** | `+10 × makanan × level` | `+1 × bata × level`; **+100** bila level selesai tanpa kehilangan nyawa | `10000 − (langkah × 50) − (detik × 10)`, minimum 0 |
| **Rekor** | Skor tertinggi | Skor tertinggi | Skor tertinggi (rumus di atas; makin kecil langkah & waktu, makin tinggi) |
| **Touch** | Swipe | Geser paddle | Tap |
| **Keyboard** | Panah / WASD | Panah kiri-kanan | Tab + Enter/Space |
| **Tema retro-modern** | Grid gelap, garis neon, ekor memudar | Bata bertekstur, partikel hancur | Kartu dengan belakang bermotif pixel |

**Lapisan kontrol DOM — wajib, bukan opsional (keputusan Agent).**

Canvas 2D **hanya untuk menampilkan**. Sebuah `<canvas>` telanjang adalah gambar tanpa label dan tanpa kontrol yang bisa difokus — mustahil memenuhi SC-4 (harus bisa dimainkan penuh dengan keyboard). Karena itu setiap game wajib menyertakan:

- **Kontrol DOM sungguhan** yang bisa difokus: tombol arah, tombol aksi, atau grid dengan *roving tabindex*.
- **Skor & status diumumkan** lewat `aria-live="polite"` (bukan hanya digambar di kanvas).
- **Alternatif teks** untuk kanvas (`role="img"` + deskripsi status papan).
- **Tombol Mulai / Pause / Ulang** yang nyata, bisa dijangkau Tab.
- `Esc` atau `P` untuk pause dari mana pun.

Ketentuan teknis bersama:

- Target **60 fps**; gunakan `requestAnimationFrame` dengan **delta time**, bukan hitungan frame.
- **Pause otomatis** saat tab kehilangan fokus atau game keluar dari layar.
- Ukuran kanvas mengikuti **device pixel ratio** agar tajam di layar Retina.
- Tidak ada audio yang berbunyi otomatis; efek suara default **mati**, dengan sakelar.
- Anggaran muat: **< 40 KB terkompresi per game**.
- Beranda hanya memuat **satu** game unggulan; dua game lain dimuat saat pertama kali dipilih (agar AC "< 1,5 s" tetap terpenuhi).

### 4.6 Penyimpanan Lokal

Kunci `localStorage` dengan namespace `gamein:`:

| Kunci | Isi |
|---|---|
| `gamein:scores:v1` | `{ snake: 120, breakout: 45, memory: { score, moves, ms } }` |
| `gamein:settings:v1` | `{ sound: false, contrast: "normal" \| "high", reducedMotion: false }` |
| `gamein:theme` | `"light" \| "dark" \| "system"` |
| `gamein:lang` | `"id" \| "en"` |

- Semua akses dibungkus `try/catch`; bila gagal, situs tetap berfungsi penuh tanpa menyimpan.
- Versi disertakan (`v1`) agar perubahan skema di masa depan tidak merusak data lama.

### 4.7 Aksesibilitas

- Target **WCAG 2.2 AA**, dengan Lighthouse Accessibility = 100 (SC-4).
- Kontras teks minimal 4.5:1; fokus terlihat jelas dan tidak pernah dihilangkan tanpa pengganti.
- Mini-game menyediakan **mode kontras tinggi** dan **mode tanpa getar/kilat**.
- Semua kontrol dapat dioperasikan keyboard; urutan tab logis; tersedia tautan "lewati ke konten".
- `prefers-reduced-motion` dihormati di seluruh situs dan game.

### 4.8 Kinerja

| Metrik | Anggaran |
|---|---|
| HTML halaman katalog (sebelum data) | < 30 KB terkompresi |
| JS halaman katalog | < 60 KB terkompresi |
| JS halaman detail game | < 15 KB terkompresi |
| Payload mini-game | < 40 KB terkompresi per game |
| LCP di 4G lambat | < 2,5 s |
| CLS | < 0,05 |
| Total aset gambar | ±15 MB (dimuat bertahap) |

- Cover dimuat *lazy* dengan `width`/`height` eksplisit untuk mencegah layout shift.
- Daftar 1.496 kartu **tidak dirender sekaligus** — gunakan pemuatan bertahap/paginasi.

### 4.9 Keamanan & Privasi

- **Tidak ada data pribadi yang dikumpulkan.** Tidak ada analytics, cookie pelacak, atau form yang mengirim data ke mana pun.
- Tanpa backend berarti tidak ada permukaan serangan server. Risiko utama hanya **XSS dari konten** — karena itu konten editorial disimpan sebagai file, bukan HTML mentah yang di-`innerHTML`.
- Halaman `/kontak` tidak mengirim data: hanya menampilkan alamat kontak.
- Bila kelak ditambah analitik, wajib memakai yang bebas cookie dan diungkapkan di `/tentang`.

### 4.10 Dua Bahasa

- Rute: `/id/...` (default) dan `/en/...`.
- Semua string antarmuka lewat berkas terjemahan; **tidak ada teks keras di dalam komponen**.
- Konten editorial (30 review + 12 artikel) tersedia di kedua bahasa sebagai berkas terpisah.
- Data katalog (nama game, genre, platform) **tidak** diterjemahkan — nama judul game memang tidak diterjemahkan; istilah genre dipetakan ke label terlokalisasi.

---

## 5. Risks & Roadmap

### 5.1 Roadmap Bertahap

| Fase | Isi | Definisi selesai |
|---|---|---|
| **MVP** | Kerangka situs, sistem desain, 3 mini-game, katalog + detail (deskripsi diperkaya multi-sumber), filter & pencarian, muat-lebih-banyak, `/tentang`, dua bahasa (string antarmuka), mode gelap utama + terang sederhana | SC-2, SC-5, SC-6, SC-7 lulus; **SC-8 sebatas string antarmuka**; SC-1 disetujui untuk halaman Beranda, Katalog, Detail, Arcade |
| **v1.1** | **30 review + 12 artikel lengkap (dua bahasa)**, halaman koleksi/tema, mode kontras tinggi penuh | SC-1 lulus untuk seluruh situs; SC-3 & SC-4 tercapai di semua tipe halaman; **SC-8 lengkap** |
| **v2.0** | Penambahan mini-game ke-4+, optimasi aset lanjutan, kurasi lanjutan | Ditentukan setelah v1.1 dinilai |

**Diputuskan:** konten editorial masuk **v1.1**, bukan MVP. Alasannya: menulis 30 review + 12 artikel di dua bahasa sebelum sistem desain tervalidasi berisiko menghasilkan tulisan yang harus dirombak. Urutan ini juga menjaga MVP tetap fokus pada bagian paling berisiko teknis.

**Catatan:** di MVP, rute `/review` dan `/artikel` **tetap ada** dengan *empty state* yang jujur ("review sedang disiapkan"), bukan halaman 404 — agar struktur navigasi sudah terbukti sejak awal.

**Urutan pengerjaan yang saya usulkan:** sistem desain dulu → mini-game (paling berisiko teknis) → katalog → konten editorial. Alasannya: mini-game adalah bagian yang paling mungkin memaksa perubahan sistem desain, jadi lebih baik ditemukan lebih awal.

### 5.2 Risiko Teknis

| Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|
| **Grid campuran (artwork asli + cover buatan) terlihat tidak konsisten** | Tinggi — langsung menyerang SC-1 | Tinggi | Bingkai & perlakuan seragam; cover prosedural bergaya cartridge yang sengaja; review visual lebih awal di Pen; sakelar untuk menjadikan seluruh cover prosedural |
| **Risiko hak cipta artwork Steam** | Sedang–tinggi bila situs menjadi publik | Sedang | Diungkap di `/tentang`; satu tombol konfigurasi untuk beralih ke 100% cover prosedural |
| **Kesalahan atribusi studio dari Wikidata** | Sedang — kredibilitas | Sudah terbukti ada | Catatan jujur di `/tentang`; ruang untuk koreksi manual per entri |
| **Waktu build membengkak** (±3.100 halaman × 2 bahasa) | Sedang — memperlambat iterasi | Sedang | Ukur waktu build sejak awal; bila > 5 menit, pisahkan bahasa atau render katalog on-demand |
| **Pemuatan 1.496 kartu membuat HP lemot** | Sedang | Sedang | Pemuatan bertahap, `content-visibility`, gambar lazy dengan dimensi eksplisit |
| **Kontrol touch terasa tidak pas di HP** | Sedang | Sedang | Uji langsung di perangkat; area sentuh ≥ 44 px; uji Playwright untuk jalur keyboard |
| **Mini-game terasa seperti demo teknis** | Sedang — menyerang anti-goal | Sedang | Polesan umpan balik (getar, partikel, perayaan rekor) + kurva kesulitan, bukan hanya mekanik dasar |

### 5.3 Keputusan yang Sudah Dikunci

| # | Keputusan | Nilai |
|---|---|---|
| D1 | Perkaya deskripsi game | **Ya, multi-sumber**: idwiki (42%) → enwiki (99%) → Wikidata → tulisan sendiri. Steam hanya jadi rujukan tulis, tidak disalin |
| D2 | Konten editorial di MVP? | **Tidak** — masuk v1.1. Rute `/review` & `/artikel` tetap ada dengan empty state |
| D3 | Bentuk daftar katalog | **"Muat lebih banyak"**, 48 per batch, nomor batch di URL (`?page=`) |
| D4 | Bentuk URL bahasa | **Selalu berprefiks** `/id/` dan `/en/`; `/` → `/id/` |
| D5 | Mode terang | **Gelap utama + terang sederhana** (bukan dua desain penuh) |
| D6 | Jumlah mini-game MVP | **3** (Snake, Breakout, Memory). Game ke-4 dievaluasi setelah MVP |
| D7 | Halaman koleksi/tema | **v1.1**, bukan MVP |
| D8 | Pencarian toleran salah ketik | **Dibatalkan** — diganti pencocokan substring yang mengabaikan diakritik |
| D9 | Aksesibilitas mini-game | **Canvas untuk tampilan saja + lapisan kontrol DOM wajib** |
| D10 | Filter tema kosong (65% katalog) | Tambah opsi eksplisit **"Tema tidak tercatat"** |

### 5.4 Pertanyaan Terbuka (TBD)

Hanya tiga hal tersisa — semuanya **tidak menghalangi** mulainya tahap desain:

| # | Pertanyaan | Perlu dijawab sebelum |
|---|---|---|
| **T1** | **Nama domain / target deploy?** (GitHub Pages, Netlify, Vercel, atau lokal saja) | Deploy pertama |
| **T2** | **Lisensi project?** (MIT, CC-BY, atau tanpa lisensi) | Publikasi |
| **T3** | **Deskripsi hasil perkaya Wikipedia**: tampilkan apa adanya, atau aku parafrase ulang agar lebih bebas? | Saat pipeline deskripsi dibangun |

### 5.5 Keputusan yang Saya Ambil Setelah Builder Check **(keputusan Agent)**

Sebuah reviewer segar memeriksa PRD ini terhadap data dan folder project yang nyata. Ia menemukan 8 masalah. Berikut yang saya putuskan sendiri — bukan sesuatu yang kamu setujui:

| Temuan reviewer | Keputusan saya |
|---|---|
| 5 slug tidak unik → SC-2 tidak tercapai | **Diperbaiki di data**, bukan di PRD. QID ditambahkan pada tabrakan → 1.496/1.496 unik, dijaga assertion. Semua game dipertahankan, tidak ada yang dibuang |
| Genre & tema tumpang tindih di 88 game | **Diperbaiki di data** → 0 |
| Contoh JSON di PRD salah (Q37123 `themes` bukan `["Sci-Fi"]`, `slug` tidak seperti tertulis) | **Diperbaiki** di bagian 4.3 |
| Klaim "game pra-2003 tidak punya Steam" salah (134 di antaranya punya) | **Diperbaiki** di bagian 4.4 |
| 4 field bisa **tidak ada key-nya sama sekali** (`steamAppId`, `series`, dll.) | **Ditambahkan peringatan eksplisit** di 4.3: tipe opsional, wajib penjagaan sebelum akses |
| Filter tema kosong untuk 65% katalog | **Diputuskan:** tambahkan opsi filter eksplisit **"Tema tidak tercatat"** agar 980 game itu tidak hilang diam-diam dari hasil filter |
| Mini-game berbasis Canvas bertabrakan dengan SC-4 (harus bisa dimainkan penuh dengan keyboard) | **Diputuskan:** Canvas hanya untuk *tampilan*. Setiap game wajib punya **lapisan kontrol DOM sungguhan** (tombol focusable / grid roving-tabindex) + `aria-live` untuk skor. Aksesibilitas tidak dinegosiasikan. **Bagian 4.1 dan 4.5 saya perbarui** sesuai ini |
| Pencarian judul "toleran salah ketik" tidak bisa dilakukan Pagefind | **Diputuskan:** batalkan AC "toleran salah ketik" sebagai syarat. Pencarian judul = pencocokan substring yang mengabaikan diakritik & besar-kecil huruf, di sisi klien. Pagefind hanya untuk konten editorial |
| Aturan & skor mini-game belum cukup rinci untuk dua pembangun menghasilkan game yang sama | **Diputuskan:** angka beku ditulis di 4.5 (ukuran grid, kurva kecepatan, rumus skor) |
| Rantai skrip riset terputus (nama berkas berbeda-beda, tidak ada yang menghasilkan `data/games.json`) | **Diakui sebagai utang.** `fetch_wikidata.py` → `clean_wikidata.py` → `fix_dataset.py` → `enrich_steam_appid.py`. Perlu dirapikan jadi satu alur bernama argumen sebelum MVP selesai |
| Tema gelap/terang: kunci `localStorage` untuk suara & kontras tinggi belum ada di tabel 4.6 | **Diputuskan:** tambahkan `gamein:settings:v1 = { sound, contrast, reducedMotion }` |

**Satu temuan reviewer yang saya tolak** (dengan bukti): ia menyatakan ekstrapolasi aset cover "tidak konsisten" karena 80% × 760 + 16% × 760 ≈ 632, bukan 732. Itu **salah baca**: persentase 80% dan 16% dihitung dari **sampel 80 game**, bukan dari 760. Perhitungan yang benar adalah (64 + 13) / 80 = 96,2%, lalu 760 × 0,9625 = 732. Angka di PRD sudah benar; saya hanya membuat perhitungannya eksplisit di 4.4 agar tidak salah baca lagi.

---

## Lampiran A — Aset Riset yang Sudah Ada di Project

| Berkas | Isi |
|---|---|
| `data/games.json` | 1.496 game bersih (CC0), termasuk `steamAppId`, slug unik |
| `research/fetch_wikidata.py` | Pengambil data dari Wikidata SPARQL |
| `research/clean_wikidata.py` | Pembersih: resolve label, pisah genre/tema, slug |
| `research/fix_dataset.py` | Memperbaiki tabrakan slug + tumpang tindih genre/tema (idempoten) |
| `research/enrich_steam_appid.py` | Menambah `steamAppId` ke dataset |
| `research/probe_wikipedia.py` | Uji kelayakan pengayaan deskripsi dari Wikipedia |
| `research/probe_sources.py` | Mengukur cakupan semua sumber deskripsi (sampel 120 game) |
| `research/_probe_report.md` | Bukti hasil uji Wikipedia (7/8 berhasil) |
| `research/_sources_report.md` | Bukti cakupan: enwiki 99%, idwiki 42%, Steam 100% dari game Steam |

Script ini bisa dijalankan ulang kapan pun untuk memperbarui atau memperluas katalog (menambah jumlah game, menambah field) tanpa riset dari nol.

> **Utang teknis yang diakui:** rantai skrip ini **belum rapi**. `fetch_wikidata.py` masih memakai nama berkas bawaan (`wd_games.json`), sedangkan `clean_wikidata.py` masih menulis `wd_games_clean.json` dengan nama berkas yang di-hardcode — tidak ada yang langsung menghasilkan `data/games.json` tanpa langkah penyalinan manual. Perlu dirapikan menjadi satu alur dengan argumen path sebelum MVP selesai (lihat 5.4).

## Lampiran B — Metode Riset & Kejujuran Angka

- Sumber data: **Wikidata Query Service**, kelas "video game" (`Q7889`), diurutkan berdasarkan jumlah sitelink (menunjukkan seberapa terkenal game tersebut), diambil 1.500 teratas.
- Lisensi: **CC0** (domain publik) — bebas dipakai, termasuk komersial.
- **Yang gagal dan tidak dipakai:** SteamSpy (`request=all` dibatasi, hanya mengembalikan 100 entri), beberapa URL dataset GitHub (404), dan Wikidata Entity API (kena rate limit). Angka cakupan cover berasal dari **uji sampel nyata 80 + 60 game**, bukan perkiraan.
- **Keterbatasan pengukuran:** cakupan cover diekstrapolasi dari sampel 80 game. Angka sebenarnya bisa bergeser beberapa persen saat seluruh 760 game diambil.
