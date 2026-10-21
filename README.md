<div align="center">

<img src="src/assets/brand/mascot-head.svg" alt="GameIn" width="120" height="117" />

# GameIn

**Katalog game lintas era. Jelajah, mainkan, lalu baca konteksnya.**

[![Live](https://img.shields.io/badge/live-gamein--8cq.pages.dev-C6F24E?style=flat-square)](https://gamein-8cq.pages.dev)
[![Astro](https://img.shields.io/badge/Astro-5-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-3B2F23?style=flat-square)](LICENSE)

[**Buka situs**](https://gamein-8cq.pages.dev) · [Katalog](https://gamein-8cq.pages.dev/id/katalog/) · [Arcade](https://gamein-8cq.pages.dev/id/arcade/) · [Metodologi](https://gamein-8cq.pages.dev/id/tentang/#metodologi)

</div>

---

## Tentang

GameIn adalah katalog game web statis dengan **1.496 record** yang bisa dijelajahi lewat
dekade, genre, dan platform. Katalog adalah porosnya; dua lapisan lain menempel padanya:
**Main** (tiga mini-game orisinal) dan **Baca** (artikel yang selalu menaut kembali ke
record katalog).

Seluruhnya statis. Tidak ada akun, tidak ada database, tidak ada backend. Situs dibangun
sekali menjadi 5.003 halaman HTML dan dilayani dari CDN.

### Tiga pilar

| Pilar | Isi |
|---|---|
| **Jelajah** | Katalog 1.496 game, filter dekade/genre/platform, pencarian, 918 halaman koleksi per bahasa, detail per game |
| **Main** | Snake, Breakout, Memory Match — semuanya digambar di kanvas, tanpa aset gambar, tanpa backend |
| **Baca** | Artikel dan review yang menyebut game, tahun, dan sumbernya |

## Mini-game

Ketiganya orisinal, dibangun dari nol dengan Canvas 2D dan Web Audio. Nol file gambar,
nol file audio.

| Game | Mekanik tanda tangan | Isi |
|---|---|---|
| **Snake** | Grid adaptif yang ditukar saat rotasi tanpa mengulang ronde | Tiga makanan sekaligus, racun dan bom memotong badan, audio sintesis |
| **Breakout** | **Charge & Break** — tiap bata hancur menambah charge; saat penuh, bola menjadi tembus | 5 level, 3 tingkat kekerasan berkode warna, 4 boost (satu merugikan) |
| **Memory** | **Jejak Ingatan** — kartu salah menyimpan bayangan simbol yang memudar dalam 7 detik | 8 tahap (12–48 kartu), 24 ilustrasi botani digambar lewat path canvas |

## Stack

| Bagian | Teknologi |
|---|---|
| Framework | Astro 5 (static output, zero JS by default) |
| Styling | Tailwind CSS 4 + token CSS sendiri |
| Bahasa | TypeScript strict |
| Font | Bricolage Grotesque + Hanken Grotesk (self-hosted via Fontsource) |
| Ikon | Lucide via `astro-icon` |
| Test | Vitest (202 test) + Python `unittest` (159 test) |
| Deploy | Cloudflare Pages (direct upload) |

## Menjalankan secara lokal

```bash
npm install
npm run dev        # http://localhost:4321
```

Perintah lain:

```bash
npm run check      # astro check: tipe + diagnostik
npm test           # 202 test Vitest
npm run build      # build 5.003 halaman + sitemap + robots.txt
npm run preview    # pratinjau hasil build
```

Butuh **Node.js 20+**. Tidak ada environment variable yang wajib diisi; `SITE_URL`
opsional dan sudah punya nilai bawaan ke domain produksi (dipakai untuk canonical,
hreflang, dan sitemap). `.env.example` hanya contoh untuk tooling tambahan.

## Struktur

```
src/
├── assets/
│   ├── arcade/          thumbnail kartu Arcade (hasil render dari game asli)
│   ├── brand/           logo maskot
│   ├── games/           artwork game
│   └── thumbs/          1.495 thumbnail katalog
├── components/          UI, kartu, dan chrome game (Hud, BoardFrame, Overlay, rail)
├── games/               mesin mini-game, murni dan bisa diuji tanpa DOM
│   ├── snake/           rules, game, render, audio, index
│   ├── breakout/        rules, game, render, audio, overlay, index
│   └── memory/          rules, engine, render, symbols, audio, index
├── i18n/                kamus id + en
├── layouts/             kerangka halaman publik
├── lib/                 katalog, filter, thumbnail, konten
├── pages/               rute (18 berkas sumber → 5.003 halaman)
└── styles/              token + global

data/                    dataset game (baseline, corrected, enriched)
design/                  manifest desain, brand, referensi game
docs/                    PRD, DESIGN, spesifikasi game, rencana kerja
research/                pipeline pengumpulan data + test Python
scripts/                 generator sitemap dan alat bantu build
tests/                   test Vitest
```

Mesin game sengaja dipisah dari controller DOM: `rules` dan `game` adalah fungsi murni
yang diuji tanpa browser, sedangkan `index` menyambungkannya ke kanvas, input, dan i18n.

## Data & lisensi

Proyek ini memakai tiga jenis materi dengan lisensi berbeda. **Kode tidak melisensikan
ulang data dan gambar.**

### Kode

MIT — lihat [LICENSE](LICENSE). Berlaku untuk kode sumber di `src/`, `scripts/`,
`tests/`, dan `research/`.

### Teks ringkasan game

Sebagian ringkasan diturunkan dari artikel **Wikipedia**, yang berlisensi
**[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**. Setiap record yang
memakai sumber ini mencantumkan atribusi dan tautan ke artikel aslinya di halaman detail
game. Ringkasan berbahasa Indonesia **tidak diterjemahkan mesin** — yang belum punya
padanan jujur dibiarkan kosong dan diberi label.

### Thumbnail dan artwork

Thumbnail diambil dari sumber resmi penerbit, lalu **SteamGridDB**, lalu pencarian gambar.
Hak cipta tetap milik pemiliknya masing-masing. Thumbnail disertakan untuk identifikasi
dan tidak dilisensikan ulang di bawah MIT. Sumber per gambar dicatat di
`design/thumbnail-manifest.json`.

Jika Anda pemegang hak dan ingin sebuah gambar dihapus, buka issue.

### Data game

Dataset di `data/` disusun dari sumber publik. Struktur dan aturan validasinya ada di
`research/`.

## Metodologi

Setiap angka dan klaim di situs berasal dari sumber yang bisa diperiksa. Bagian
[Metodologi](https://gamein-8cq.pages.dev/id/tentang/#metodologi) di halaman Tentang
menjelaskan cara data dikumpulkan, apa yang diverifikasi, dan apa yang masih belum.

## Yang belum ada

Ditulis apa adanya supaya tidak menyesatkan:

- **Audio ketiga mini-game belum pernah didengar manusia.** Semua pengujian berjalan di
  browser headless yang tidak memutar suara.
- **Belum diuji di HP fisik.** Verifikasi layout memakai emulasi viewport 320–1440 px.
- **Belum diuji Safari dan Firefox.** Pengujian hanya di Chromium.
- **Kontrol sentuh belum diuji jari nyata**, hanya `PointerEvent` sintetis.
- Sebagian ringkasan berbahasa Indonesia masih kosong dan diberi label jujur.

## Lisensi pihak ketiga

- [Astro](https://astro.build) — MIT
- [Tailwind CSS](https://tailwindcss.com) — MIT
- [Lucide](https://lucide.dev) — ISC
- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage),
  [Hanken Grotesk](https://github.com/hankendesign/hanken-grotesk) — SIL Open Font License 1.1

---

<div align="center">

Dibuat oleh [MuhammadFaza-DU](https://github.com/MuhammadFaza-DU)

</div>
