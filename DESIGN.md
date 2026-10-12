---
version: alpha
name: gamein
description: Retro-neon arcade hub — katalog 1.496 game, 3 mini-game playable, review dan artikel dua bahasa
colors:
  bg: "#0A0E14"
  surface: "#111826"
  surface2: "#1A2333"
  text-primary: "#F2F5F9"
  text-secondary: "#A8B3C7"
  accent: "#22D3EE"
  accent-soft: "#164E63"
  border: "#243044"
typography:
  display:
    fontFamily: Chakra Petch
    fontSize: 48px
    lineHeight: 1.1
    fontWeight: 700
  body:
    fontFamily: Space Grotesk
    fontSize: 16px
    lineHeight: 1.6
    fontWeight: 400
  mono:
    fontFamily: JetBrains Mono
    fontSize: 12px
    lineHeight: 1.5
    fontWeight: 400
rounded:
  base: 6px
  card: 10px
  pill: 999px
spacing:
  unit: 8px
  section: 64px
  card-gap: 16px
components:
  - Navbar
  - ButtonPrimary
  - ButtonGhost
  - Chip
  - CartridgeCard
  - FilterBar
  - GamePanel
---

## Overview

`gamein` adalah hub game retro-modern: arcade yang langsung dimainkan, katalog 1.496 game nyata, serta review dan artikel. Bahasa desainnya adalah arcade yang hemat — satu aksen cyan elektrik di atas gelap pekat, judul retro-teknis, isi geometris yang bersih, dan angka mono. Terang ada sebagai mode kertas hangat yang sederhana, bukan desain kedua yang penuh.

Keputusan yang mengikat seluruh situs: teks ditulis dalam kalimat natural (tidak ada full-kapital), satu aksen untuk satu tujuan, dan cover artwork asli serta cover buatan sendiri selalu tampil dalam bingkai yang sama sehingga grid terbaca sebagai satu sistem.

## Colors

Satu aksen cyan untuk seluruh situs. Netral di-tint biru di mode gelap dan hangat di mode terang. Status memakai warna yang berjarak minimal 15 derajat hue dari cyan.

| Peran | Gelap | Terang |
|---|---|---|
| Latar halaman | `#0A0E14` | `#FAF5EB` |
| Permukaan kartu | `#111826` | `#FFFFFF` |
| Permukaan sekunder | `#1A2333` | `#F1EAD9` |
| Teks utama | `#F2F5F9` | `#14120E` |
| Teks sekunder | `#A8B3C7` | `#5A5A4E` |
| Aksen (satu-satunya) | `#22D3EE` | `#0E7490` |
| Aksen lembut (latar chip) | `#164E63` | `#CFF6FE` |
| Garis/batas | `#243044` | `#E3DCC8` |

Aturan pakai: tombol utama memakai latar aksen dengan label gelap. Teks aksen hanya untuk skor, status aktif, dan label kecil — bukan untuk paragraf. Glow neon hanya pada aksen kecil (garis fokus, skor, tombol utama) dan lembut. Tidak ada gradien ungu-biru AI, tidak ada glow luar yang menyilaukan.

## Themes

Mode gelap adalah identitas utama. Mode terang mengikuti preferensi sistem secara default, dengan sakelar manual yang tersimpan di `gamein:theme`. Kedua mode memakai struktur dan radius yang sama — hanya token warna yang diganti sesuai tabel di atas. Tidak ada section yang membalik tema di tengah halaman.

## Typography

Tiga font dari Google Fonts, masing-masing satu pekerjaan:

| Peran | Font | Bobot dimuat | Pakai untuk |
|---|---|---|---|
| Judul | Chakra Petch | 500, 600, 700 | Headline, logo, inisial cover cartridge |
| Penjelas | Space Grotesk | 400, 500, 600 | Paragraf, navigasi, label tombol |
| Angka dan meta | JetBrains Mono | 400, 500, 700 | Skor, tahun, platform, filter chip |

Aturan yang mengikat:

- Kalimat natural, bukan full-kapital. Case diatur lewat `text-transform` bila perlu, tidak dengan menulis ulang copy.
- Headline 48px/1.1 di desktop, turun proporsional di layar kecil. Maksimal 2 baris untuk hero.
- Isi 16px/1.6, maksimal 65 karakter per baris untuk artikel.
- Semua angka yang berubah (skor, timer, hitung hasil filter) memakai `font-variant-numeric: tabular-nums`.
- Input memakai 16px di mobile agar iOS tidak zoom.
- Tidak memakai Inter, Arial, atau system default sebagai pilihan utama.

## Layout

Grid 8px. Lebar konten maksimal 1400px, tengah otomatis. Breakpoint 640, 768, 1024, 1280, 1536. Tinggi hero memakai `min-h-[100dvh]`, bukan `h-screen`.

- Beranda: split 50/50 — kiri copy (eyebrow, headline, subhead maksimal 20 kata, 1 tombol utama + 1 tombol bayangan, baris statistik chip), kanan panel game yang langsung dimainkan.
- Katalog: grid kartu sedang (2 kolom di HP, 4 sampai 6 di desktop), 48 kartu per batch lewat tombol muat-lebih-banyak dengan `?page=` di URL. Semua kartu adalah tautan `<a>` sungguhan.
- Detail game: split klasik — kiri cover besar, kanan info (tahun, genre, tema, developer, publisher, platform, seri), bawah deskripsi yang diperkaya, lalu review terkait bila ada, lalu navigasi sebelum/berikutnya kronologis.
- Filter katalog: bar pencarian + chip genre + dropdown platform yang bisa dicari + slider tahun + chip tema termasuk opsi eksplisit tema tidak tercatat. Multi-pilih dalam satu facet (OR), AND antar facet.
- Jarak antar grup minimal 2x jarak dalam grup. Kontrol selalu tampil sebagai kontrol (latar, garis, atau zona toolbar) — tidak menyamar sebagai teks statis.

## Elevation & Depth

Bayangan untuk elevasi, garis untuk struktur. Bayangan di-tint mengikuti hue latar, bukan hitam murni. Gambar konten memakai outline 1px yang di-inset (`black/10` di terang, `white/10` di gelap). Di mode kontras-paksa, bayangan hilang sehingga setiap cincin bayangan didampingi `border: 1px solid transparent`.

## Shapes

Satu skala dengan aturan tertulis: tombol berbentuk pil penuh, kartu 10px, input 8px. Kartu katalog berasio 3:4 seperti cartridge, dengan baris label bawah berisi judul dan tahun. Artwork Steam dinormalkan ke rasio yang sama dan melewati bingkai yang sama (tepi, ketebalan, sudut, label) sehingga tidak ada kartu yang terlihat rusak. Tombol ditekan berskala 0.96 selama 150ms ease-out, kecuali yang nonaktif.

## Components

Navbar: merek (tanda + kata `gamein`), tautan Arcade, Katalog, Review, Artikel dengan status aktif yang jelas, sakelar bahasa ID/EN yang mempertahankan halaman, dan tombol tema. Satu baris di desktop, maksimal 72px tinggi.

ButtonPrimary dan ButtonGhost: label diawali kata kerja, satu baris di desktop, kontras AA. Ghost memakai garis, bukan fill.

Chip: label mono kecil untuk statistik, filter, dan metadata. Status aktif memakai aksen lembut dengan teks yang tetap kontras.

CartridgeCard: komponen kartu katalog. Varian prosedural (inisial besar Chakra Petch + tahun dan genre mono di atas pola piksel halus) dan varian artwork Steam (gambar dinormalkan 3:4, di-crop tanpa memotong judul atau wajah secara aneh). Keduanya berbagi lebar 240, radius 10, garis, dan body yang sama.

FilterBar: pencarian dengan contoh format sebagai placeholder (bukan instruksi), chip yang bisa di-fokus, dan empty state yang menyebut query serta menawarkan hapus filter.

GamePanel: kanvas untuk tampilan saja ditambah lapisan kontrol DOM sungguhan — tombol mulai, jeda, dan ulang yang bisa difokus, skor yang diumumkan lewat `aria-live`, dan alternatif teks untuk kanvas. Pause otomatis saat tab tidak aktif. Efek suara default mati.

Gerakan: katalog tenang (fade 150 sampai 300ms), momen arcade boleh meriah (partikel, goyang) karena kamu memintanya — tetapi setiap gerakan di balik `prefers-reduced-motion`, diganti cross-fade opacity saat dikurangi. Transisi menyebut properti yang berubah, tidak pernah `all`. Hover hanya di balik pointer yang mampu hover.

## Do's and Don'ts

- Jangan menulis teks antarmuka dalam full-kapital.
- Jangan memakai gradien ungu-biru, glassmorphism di semua permukaan, atau tiga kartu fitur yang sama besar dan simetris.
- Jangan membungkus semuanya dalam kartu atau kartu di dalam kartu.
- Jangan memakai warna sebagai satu-satunya pembawa makna — selalu ada ikon atau label.
- Jangan menganimasikan `top`, `left`, `width`, atau `height`. Hanya `transform` dan `opacity`.
- Jangan menaruh angka penting dalam font proporsional yang bergeser.
