---
version: alpha
name: GameIn
description: Katalog game web lintas era dengan tiga pilar (Jelajah, Main, Baca). Dark-first, satu accent lime, display Bricolage Grotesque, body Hanken Grotesk, warna era mengkodekan dekade record.
colors:
  bg: "#0B100D"
  surface: "#111713"
  raised: "#18211B"
  border: "#243028"
  border-strong: "#334238"
  text: "#F3F6EF"
  text-secondary: "#C9D2C6"
  text-muted: "#8E9C90"
  accent: "#C6F24E"
  primary: "#C6F24E"
  accent-hover: "#D8FF74"
  accent-ink: "#0B100D"
  accent-strong: "#C6F24E"
  accent-soft: "#1E2A12"
  danger: "#FF6B5A"
  warning: "#F2B84B"
  info: "#58D6E8"
  success: "#6FE39A"
  overlay: "#00000099"
  era-1950: "#D9A441"
  era-1960: "#E86A4A"
  era-1970: "#9BC53D"
  era-1980: "#4CC9D9"
  era-1990: "#9B8AFB"
  era-2000: "#5B8DEF"
  era-2010: "#E86AA6"
  era-2020: "#4FD18B"
typography:
  numeral-hero:
    fontFamily: Bricolage Grotesque
    fontSize: 92px
    lineHeight: 0.95
    fontWeight: 700
    letterSpacing: -4px
  display-xl:
    fontFamily: Bricolage Grotesque
    fontSize: 48px
    lineHeight: 1.02
    fontWeight: 700
    letterSpacing: -2px
  display-l:
    fontFamily: Bricolage Grotesque
    fontSize: 36px
    lineHeight: 1.05
    fontWeight: 700
    letterSpacing: -1.4px
  display-m:
    fontFamily: Bricolage Grotesque
    fontSize: 30px
    lineHeight: 1.06
    fontWeight: 700
    letterSpacing: -1.2px
  heading:
    fontFamily: Bricolage Grotesque
    fontSize: 20px
    lineHeight: 1.15
    fontWeight: 700
    letterSpacing: -0.4px
  subheading:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    lineHeight: 1.4
    fontWeight: 600
    letterSpacing: 0px
  body:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    lineHeight: 1.55
    fontWeight: 400
    letterSpacing: 0px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    lineHeight: 1.55
    fontWeight: 400
    letterSpacing: 0px
  label:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    lineHeight: 1.4
    fontWeight: 600
    letterSpacing: 0px
  caption:
    fontFamily: Hanken Grotesk
    fontSize: 11px
    lineHeight: 1.5
    fontWeight: 400
    letterSpacing: 0px
  micro:
    fontFamily: Hanken Grotesk
    fontSize: 10px
    lineHeight: 1.4
    fontWeight: 600
    letterSpacing: 0.8px
  eyebrow:
    fontFamily: Hanken Grotesk
    fontSize: 11px
    lineHeight: 1.2
    fontWeight: 600
    letterSpacing: 1.4px
rounded:
  xs: 4px
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  pill: 999px
  card: 14px
  card-featured: 20px
  chip: 10px
  badge: 6px
spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 20px
  6: 24px
  8: 32px
  10: 40px
  12: 48px
  16: 64px
  20: 80px
  24: 96px
---

## Overview

GameIn adalah katalog game web lintas era dengan tiga pilar: Jelajah sebagai poros, Main sebagai lapisan rekreasi singkat, dan Baca sebagai lapisan konteks. Arah visualnya dark-first dengan satu accent lime, display grotesque untuk judul dan angka, humanist sans untuk isi, serta warna era yang mengkodekan dekade tiap record. Katalog adalah permukaan utama; Main dan Baca adalah lapisan di atasnya, bukan produk terpisah.

**Status kontrak:** Kanvas `design.pen` dan pedoman implementasi ini disetujui pada 18 Oktober 2026. Pedoman ini juga mencatat perubahan berikutnya, termasuk navigasi bawah yang kembali digunakan pada 17 November 2026. Lihat [README](README.md) untuk versi paket dan cara menjalankan situs.

## Colors

- `bg` untuk latar halaman, `surface` untuk panel dan kartu, `raised` untuk permukaan aktif, hover, dan kontrol terpilih. Tidak ada lapisan yang lebih dalam dari `bg`.
- `accent` hanya untuk satu aksi utama per layar, marker nav aktif, chip filter aktif, dan focus ring. Jangan pakai `accent` untuk teks isi.
- `primary` adalah nama peran palet yang diwajibkan skema DESIGN.md, nilainya identik dengan `accent`. Saat menulis kode, pakai `accent`; `primary` hanya untuk kompatibilitas ekspor.
- `accent-strong` adalah varian teks dan ikon dari accent; pakai ini saat accent harus tetap terbaca di kedua tema. `accent-ink` untuk teks di atas bidang accent.
- `text` untuk judul dan label aktif, `text-secondary` untuk isi, `text-muted` untuk metadata. Jangan menurunkan opasitas teks untuk mendapatkan warna lebih redup; pakai token yang sesuai.
- `era-*` mengkodekan dekade record dan hanya boleh muncul di dalam art kartu (wash, bar, motif). Jangan pakai warna era di chrome, tombol, atau nav.
- `danger`, `warning`, `info`, `success` hanya untuk status. Jangan pakai untuk dekorasi.
- `overlay` untuk scrim di belakang dialog, sheet, dan overlay game.

## Themes

Dark adalah tema default. Light wajib lulus semua aturan yang sama; setiap komponen baru diuji di kedua tema sebelum dianggap selesai.

| Token | Light |
|---|---|
| bg | `#F6F8F2` |
| surface | `#FBFCF8` |
| raised | `#EEF2E8` |
| border | `#DDE4D6` |
| border-strong | `#C3CDBD` |
| text | `#111713` |
| text-secondary | `#2A352D` |
| text-muted | `#5E6A60` |
| accent | `#C6F24E` |
| accent-hover | `#D8FF74` |
| accent-ink | `#0B100D` |
| accent-strong | `#567015` |
| accent-soft | `#E8F6C2` |
| danger | `#C93D2E` |
| warning | `#9A6A00` |
| info | `#0E7490` |
| success | `#1F7A4D` |
| overlay | `#11171399` |
| era-1950 | `#9A6A00` |
| era-1960 | `#B03A22` |
| era-1970 | `#5F7D18` |
| era-1980 | `#0E7490` |
| era-1990 | `#5B4BC4` |
| era-2000 | `#2F5BB7` |
| era-2010 | `#A63D72` |
| era-2020 | `#1F7A4D` |

Toggle tema menunjukkan mode yang aktif, bukan mode tujuan: thumb bergeser ke sisi mode aktif dan ikon di dalam thumb adalah ikon mode itu.

## Typography

Dua family, keduanya punya alasan: Bricolage Grotesque untuk display dan angka karena punya karakter geometris yang tidak dimiliki sans default; Hanken Grotesk untuk isi dan UI karena tetap terbaca di 10–14px.

Dua belas peran di frontmatter adalah satu-satunya ukuran, berat, dan tracking yang boleh dipakai. Kebutuhan baru berarti peran baru dengan alasan tertulis, bukan nilai ad-hoc baru.

- `numeral-hero` hanya untuk tahun di art kartu dan panel dekade aktif. Jangan pakai untuk heading.
- `display-xl` untuk H1 halaman, `display-l` untuk H1 section, `display-m` untuk H2, `heading` untuk judul kartu dan H3.
- `subheading` untuk paragraf pembuka, `body` untuk isi, `body-sm` untuk meta dan sub-label.
- `label` untuk tombol, nav, dan chip. `caption` untuk keterangan dan hint.
- `micro` hanya untuk count badge dan label chip. Jangan pakai untuk teks yang dibaca berurutan.
- `eyebrow` hanya untuk kicker ALL-CAPS di atas judul section; tracking wide sudah termasuk, jangan ditambah manual.
- Berat 800 hanya untuk wordmark GameIn.

## Layout

- Dua lebar kanonik: desktop 1440 dan mobile 390. Di antara keduanya layout harus reflow tanpa scroll horizontal.
- Kolom konten maksimum 1112 di dalam shell 1440, dengan gutter 40 di desktop dan 16 di mobile.
- Sidebar selebar 224 px tampil mulai breakpoint `md`. Di layar yang lebih kecil, menu bawah menyediakan akses cepat ke Jelajah, Main, Baca, dan Tentang. Menu samping memuat navigasi lengkap dan pilihan bahasa.
- Beranda menempatkan delapan dekade di atas gambar, tahun, judul, pertanyaan, dan tautan jelajah. Mulai 1024 px, gambar dan teks berdampingan. Era hanya berpindah atas pilihan pengunjung.
- Detail memisahkan gambar dari judul dan lencana. Biarkan judul membungkus di kartu dan detail. Tampilkan satu tahun di area pembuka, termasuk ketika memakai sampul prosedural.
- Sisakan ruang 64 px ditambah area aman perangkat di bawah konten agar menu bawah tidak menutupi footer. Pada halaman koleksi, tandai Jelajah sebagai menu aktif.
- Top bar 72 di desktop dan 60 di mobile. Di mobile, top bar berisi logo, tombol cari, tombol tema, dan tombol menu (pembuka drawer).
- Ganti bahasa di mobile ada di dalam drawer (baris tersendiri di bawah item nav), bukan di footer. Di desktop tetap di top bar dan footer.
- Grid katalog: 2 kolom di ponsel, 3 mulai `md`, 4 mulai `lg`, dan 5 mulai `xl`. Jarak antarkolom dan antarbaris masing-masing 12 dan 20 px di ponsel, lalu 20 dan 24 px mulai `md`.
- Jarak antar section di kolom utama 36.
- Target sentuh minimum 44×44 untuk semua kontrol, termasuk tombol ikon dan item nav.
- Screen publik selalu punya top bar dan footer. Search overlay dan mode fullscreen sengaja tanpa chrome.

## Elevation & Depth

Tidak ada drop shadow di seluruh sistem. Kedalaman dibentuk oleh tiga lapis permukaan (`bg` → `surface` → `raised`) ditambah garis `border` 1px.

Backdrop molekul adalah lapisan dekoratif absolute di belakang konten. Jangan menambah blur, glass, atau glow untuk membuat kedalaman.

Dialog, sheet, dan overlay game memakai `overlay` sebagai scrim, bukan shadow.

## Shapes

- `rounded.pill` untuk tombol utama, tombol ikon, toggle tema, dan badge status.
- `rounded.card` untuk kartu katalog dan panel; `rounded.card-featured` untuk kartu unggulan.
- `rounded.chip` untuk chip filter dan field pencarian.
- `rounded.s` dan `rounded.xs` untuk elemen kecil di dalam kartu: bar, marker, dan potongan art.
- `rounded.badge` untuk badge era dan status.
- Jangan membuat semua elemen pill. Radius adalah penanda hierarki, bukan default.

## Components

**Button/Primary**: satu per layar. Pill, padding 14/24, latar `accent` dengan label `accent-ink`. State wajib: default, hover (`accent-hover`), focus ring accent, disabled, loading.

**Button/Secondary**: pill dengan border `border-strong` 1.5px dan latar transparan. Untuk aksi pendamping aksi utama.

**Button/Ghost**: radius `chip`, latar transparan tanpa border. Untuk aksi di dalam baris seperti filter dan lihat semua.

**Button/Icon**: 44×44 pill. Wajib punya label aksesibel meski tanpa teks terlihat.

**Button/ThemeToggle**: track pill berisi thumb accent dan dua ikon. Thumb dan ikon menunjukkan mode aktif.

**Card/Game, Card/GameOrbit, Card/GameSignal**: kartu katalog lebar 232 dengan art 150 dan meta judul, tahun, genre. Ketiga varian hanya berbeda motif art, bukan struktur atau ukuran.

**Card/Featured, Card/Editorial**: kartu unggulan dan kartu editorial untuk section kurasi. Memakai `rounded.card-featured` dan `rounded.card`.

**Chip/Filter, Chip/FilterActive**: pill. Yang pasif memakai `raised` dengan border `border`; yang aktif memakai `accent` penuh dengan teks dan count `accent-ink`.

**Field/Search**: tinggi 52, radius `m`, latar `surface` dengan border `border`, placeholder `body-sm`, dan hint shortcut. Fokus memakai ring accent.

**Nav/SidebarItem, Nav/SidebarItemActive**: baris minimum 44 px dengan ikon 17, label, dan jumlah opsional. Yang aktif memakai marker accent 3px, latar `raised`, ikon `accent-strong`, label `text`.

**Chrome/TopBar**: 72 di desktop, 60 di mobile. Berisi brand lockup (maskot + wordmark dua warna), pencarian, nav pilar, toggle tema, dan badge bahasa.

**Chrome/Sidebar**: lebar 224 px dengan tautan Beranda, koleksi, dan pilar situs.

**Chrome/Footer, Chrome/FooterMobile, Chrome/FooterGame**: footer penuh untuk halaman publik, footer ringkas untuk mobile, dan footer mini untuk shell game.

**State/Empty, State/Error, State/Loading**: wajib ada untuk setiap permukaan yang menampilkan data. Empty menyebut penyebab dan aksi berikutnya, bukan hanya "tidak ada hasil".

**Game/BoardFrame, Game/HUD, Game/OverlayStart, Game/OverlayPause**: shell mini-game. Kontrol dan tujuan terlihat sebelum sesi dimulai.

**Mobile/BottomNav, Mobile/NavDrawer, Mobile/TopBar, Mobile/FilterSheet**: chrome khusus mobile. Drawer memakai brand lockup yang sama dengan top bar.

## Motion

Durasi diambil dari token canvas. Skema DESIGN.md tidak punya kategori motion, jadi nilai ini dicatat di sini sebagai rujukan wajib. Easing bukan dari canvas (canvas statis, tidak menyimpan data animasi) melainkan keputusan desain yang disetujui user.

| Nama | Durasi | Dipakai untuk |
|---|---|---|
| fast | 120ms | hover, tekan tombol, perubahan warna |
| base | 180ms | buka tutup kecil, ganti state chip dan nav |
| slow | 240ms | drawer, sheet, overlay game |
| hero | 400ms | satu momen reveal saat halaman dimuat |

Easing:

- Masuk: `cubic-bezier(0.16, 1, 0.3, 1)`
- Keluar: `cubic-bezier(0.4, 0, 1, 1)`

Keluar selalu lebih cepat dari masuk: pakai satu tingkat durasi di bawahnya, kecuali dinyatakan lain di tabel.

### Kontrak per komponen

| Komponen | Trigger | Property | Durasi | Catatan |
|---|---|---|---|---|
| Button/Primary, Secondary, Ghost, Icon | hover | `background-color`, `border-color` | fast | Feedback langsung, tidak menggeser layout |
| Button/Primary, Secondary, Ghost, Icon | tekan | `transform: scale(0.98)` | fast | Konfirmasi tekan, kembali ke skala 1 saat lepas |
| Chip/Filter ke Chip/FilterActive | pilih | `background-color`, `color` | fast | State berubah, ukuran tidak |
| Nav/SidebarItem ke Active | pindah halaman | `background-color`, `opacity` marker | base | Marker muncul tanpa menggeser label |
| Button/ThemeToggle | toggle | `transform: translateX` pada thumb | base | Tanpa bounce; ikon berganti bersamaan |
| Mobile/NavDrawer | buka | `transform: translateX`, scrim `opacity` | slow | Masuk dari tepi, scrim menyertai |
| Mobile/NavDrawer | tutup | `transform: translateX`, scrim `opacity` | base | Keluar lebih cepat dari masuk |
| Filter | buka dan tutup | dialog, fokus langsung | seketika | Pilihan bergulir di antara judul dan tombol hasil |
| Game/OverlayStart, Game/OverlayPause | tampil | `opacity` | base | Tidak menggeser papan permainan |
| Game/OverlayStart, Game/OverlayPause | sembunyi | `opacity` | fast | Permainan langsung bisa dimainkan |
| Card/Game art | hover | `transform: scale(1.02)` pada art saja | base | Menandai kartu bisa dibuka; meta tidak ikut |
| Era | pilih | `opacity`, `translateY` | 340 dan 420 ms | Gambar mengikuti kursor maksimal 6 px horizontal dan 4 px vertikal |
| Beranda dan detail | masuk | `opacity`, `transform` | 460 dan 380 ms | Navigasi halaman memakai transisi pudar bila didukung |
| Tema | ganti | warna latar, teks, garis | 240–260 ms | Perubahan dapat dibalik |
| Field/Search | fokus | `border-color`, ring `opacity` | fast | Fokus wajib terlihat jelas |
| State/Loading | muncul | `opacity` | base | Tidak berkedip |
| Judul halaman | masuk | `transform: translateY(12px)`, `opacity` | hero | Tetap dapat digunakan selama gerakan |

### Aturan

- Animasikan posisi visual, opasitas, dan warna tanpa mengubah ukuran atau posisi elemen dalam tata letak.
- Satu momen terorkestrasi per halaman saat dimuat, yaitu hero. Sisanya feedback.
- Perubahan fokus keyboard terjadi seketika tanpa transisi, supaya responsif.
- Jangan menganimasikan aksi frekuensi tinggi: hover di setiap baris nav, scroll, atau ketikan.
- Tanpa bounce, elastic, atau loop tanpa akhir. Tidak ada elemen yang berdenyut terus-menerus.
- Saat hover dengan tetikus, kartu bergambar naik 4 px dalam 160 ms tanpa bayangan.
- `prefers-reduced-motion: reduce` meniadakan gerak masuk, efek kursor, dan transisi. Pilihan tetap ditandai saat gerak mati.

## Do's and Don'ts

**Do**

- Ambil judul, tahun, genre, dan jumlah dari katalog aktif melalui `src/lib/catalog.ts`. Sumbernya `data/enriched/games.json`. Sampel `data/fixtures/catalog-21.json` dipakai untuk pengujian. Tampilkan hanya nilai yang tersedia.
- Pertahankan tujuan tautan saat berpindah antara sidebar, menu samping, dan menu bawah.
- Uji setiap komponen di light dan dark sebelum dianggap selesai.
- Sediakan state kosong, loading, dan error sebelum layar dinyatakan selesai.
- Sertakan atribusi untuk thumbnail dan aset pihak ketiga sebelum rilis publik.
- Hormati `prefers-reduced-motion`; animasi hanya untuk feedback dan perpindahan state.

**Don't**

- Jangan mengarang statistik, testimoni, nama game, atau angka.
- Jangan memakai em dash.
- Jangan memakai gradient biru-ungu, glow, atau orb sebagai latar.
- Jangan menambah badge dekoratif seperti BETA, NEW, atau AI Powered.
- Jangan memakai warna era di chrome, tombol, atau nav.
- Jangan memakai drop shadow untuk kedalaman.
- Jangan menambah ukuran font, berat, atau nilai tracking di luar dua belas peran.
- Jangan menampilkan tautan nav ke halaman yang belum ada.
- Jangan memakai ikon dekoratif tanpa makna; kalau tidak ada ikon yang relevan, pakai teks saja.
