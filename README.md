<div align="center">

<img src="src/assets/brand/mascot-head.svg" alt="GameIn" width="120" height="117" />

# GameIn

**Katalog game lintas era. Jelajah, mainkan, lalu baca konteksnya.**

[![Live](https://img.shields.io/badge/live-gamein--8cq.pages.dev-C6F24E?style=flat-square)](https://gamein-8cq.pages.dev)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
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

Situs berjalan tanpa akun, database, atau backend. Dengan data saat ini, Astro membangun
5.003 halaman. Berkas pengalihan dari `/` ke `/id/` melengkapi hasilnya menjadi
5.004 berkas HTML. Sitemap mencantumkan 4.744 URL. Enam draf Baca tetap bisa dibuka
lewat tautan langsung dan memakai `noindex` sampai selesai ditinjau.

### Tiga pilar

| Pilar | Isi |
|---|---|
| **Jelajah** | Delapan dekade interaktif, 1.496 game, pencarian dan filter menurut tahun, dekade, genre, tema, dan platform, 918 halaman koleksi per bahasa, serta detail dan rekomendasi lintas era |
| **Main** | Snake, Breakout, Memory Match — semuanya digambar di kanvas, tanpa aset gambar, tanpa backend |
| **Baca** | Enam draf artikel bahasa Indonesia yang dapat dibaca dan ditautkan ke katalog. Belum ada ulasan terbit. |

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
| Framework | Astro 7, keluaran statis |
| Styling | Tailwind CSS 4 + token CSS sendiri |
| Bahasa | TypeScript strict |
| Font | Bricolage Grotesque + Hanken Grotesk (self-hosted via Fontsource) |
| Ikon | Lucide via `astro-icon` |
| Pengujian | Vitest 5 dan Python `unittest` |
| Hosting | Cloudflare Pages |

## Menjalankan secara lokal

Gunakan **Node.js 26.15.0 atau lebih baru**. Versi yang diuji adalah Node.js 26.15.0
dan npm 11.21.3. `engines.node` menetapkan batas minimum proyek. Gunakan `npm ci`
agar paket yang dipasang sesuai dengan `package-lock.json`.

```bash
npm ci
npm run dev        # http://localhost:4321
```

Perintah lain:

```bash
npm run check      # astro check: tipe + diagnostik
npm test           # tes situs dan ketiga mini-game
python -m unittest discover -s research/tests -t .  # 159 tes data
npm run build      # build 5.003 halaman + sitemap + robots.txt
npm run preview    # pratinjau hasil build
```

Tidak ada variabel lingkungan yang wajib diisi. `SITE_URL`
opsional dan sudah punya nilai bawaan ke domain produksi (dipakai untuk canonical,
hreflang, dan sitemap). `.env.example` hanya contoh untuk tooling tambahan.

### Pemeliharaan paket

`package.json` membatasi dua kelompok dependensi melalui `overrides`:

- `@astrojs/check` memakai `@astrojs/language-server` 2.17.3 dan `@astrojs/astro2tsx`
  0.1.5. Kombinasi 2.17.5 dan 0.1.6 gagal menjalankan `convertToTsx` di lingkungan uji.
- `svgo` 4.1.0 memakai `css-select` 7.0.0, `css-what` 8.1.0, dan `domutils` 4.1.2.
  Versi ini mengatasi temuan audit pada pemrosesan SVG. `css-select` dan `css-what`
  melampaui rentang versi yang diminta langsung oleh SVGO.

Saat memperbarui paket induk, uji kembali kebutuhan setiap batasan. Periksa
`npm audit`, `npm ls --all`, tipe, tes, build, dan tampilan ikon setelah instalasi bersih.

### Publikasi

`npm run preview` menampilkan hasil build secara lokal. **`npm run deploy` membangun
ulang dan mengunggah hasilnya ke produksi** di Cloudflare Pages (`gamein`, branch
`master`). Perintah ini memerlukan [Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/)
yang tersedia di PATH dan akses ke proyek. Instalasi paket GameIn tidak memasang
Wrangler. Periksa target dan pengaturan deployment sebelum menerbitkan perubahan.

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
├── pages/               rute halaman dan indeks JSON
└── styles/              token + global

data/                    dataset game (baseline, corrected, enriched)
design/                  manifest desain, brand, referensi game
docs/                    spesifikasi game dan riwayat rencana kerja
PRD.md                   tujuan produk dan kriteria penerimaan
DESIGN.md                pedoman tampilan dan interaksi
research/                pipeline pengumpulan data + test Python
scripts/                 generator sitemap dan alat bantu build
tests/                   test Vitest
```

Mesin game sengaja dipisah dari controller DOM: `rules` dan `game` adalah fungsi murni
yang diuji tanpa browser, sedangkan `index` menyambungkannya ke kanvas, input, dan i18n.

## Data & lisensi

**Lisensi kode tidak mencakup data, ringkasan, atau gambar.**

### Kode

MIT — lihat [LICENSE](LICENSE). Berlaku untuk kode sumber di `src/`, `scripts/`,
`tests/`, dan `research/`.

### Teks ringkasan game

Sebagian ringkasan diturunkan dari artikel **Wikipedia**, yang berlisensi
**[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**. Setiap record yang
memakai sumber ini mencantumkan atribusi dan tautan ke artikel aslinya di halaman detail
game. Jika ringkasan dalam bahasa halaman belum tersedia, situs menampilkan bahasa
lain yang tersedia dengan label. Tidak ada terjemahan mesin.

### Thumbnail dan artwork

[Skrip pengumpulan](research/fetch_thumbnails.py) mencoba Steam, Wikimedia Commons,
Wikipedia, lalu pencarian gambar.
Hak cipta tetap milik pemiliknya masing-masing. Thumbnail disertakan untuk identifikasi
dan tidak dilisensikan ulang di bawah MIT. `design/thumbnail-manifest.json` memuat
21 entri sampel. Verifikasi sumber dan lisensi seluruh gambar katalog belum lengkap.
Katalog menampilkan 1.491 gambar. Lima entri memakai motif prosedural karena
gambar belum tersedia atau kecocokannya belum pasti.

Jika Anda pemegang hak dan ingin sebuah gambar dihapus, buka issue.

### Data game

Dataset di `data/` disusun dari sumber publik. Struktur dan aturan validasinya ada di
`research/`.

## Metodologi

Bagian [Metodologi](https://gamein-8cq.pages.dev/id/tentang/#metodologi) di halaman Tentang
menjelaskan cara data dikumpulkan, apa yang diverifikasi, dan apa yang masih belum.

## Batas pengujian dan cakupan data

- Kualitas suara ketiga mini-game belum diverifikasi dengan mendengarkan langsung.
- Pengujian browser dilakukan di Chromium. Safari dan Firefox belum diuji.
- Simulasi ukuran layar dan input belum mencakup sentuhan langsung di HP fisik.
- Data saat ini memuat 619 ringkasan Indonesia dan 1.490 ringkasan Inggris.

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
