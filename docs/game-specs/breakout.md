# Spesifikasi GameIn — Breakout

Status: **draft, menunggu approval visual** · Diperbarui 2026-10-20
Sumber angka: `rea/breakout-neon-drift/FINDINGS.md`, `rea/breakout-breakwall/FINDINGS.md`

## Identitas

| Item | Nilai |
|---|---|
| Pilar | **Main** — rekreasi singkat |
| Mekanik tanda tangan | **Charge & Break** |
| Level | **5**, kurva perkenalan → puncak |
| Boost | **4**, satu di antaranya merugikan |
| Nyawa | 3. Saat nyawa habis, ronde berakhir. Main lagi dimulai di level 1 dengan skor 0. |
| Gaya visual | Batu + lumut, aksen lime GameIn |
| Audio | Sintesis Web Audio, nol file |

## Mekanik tanda tangan: Charge & Break

Breakwall punya "boost yang bisa merugikan". Neon Drift punya "pukul tepi paddle
sambil bergerak". Keduanya sudah punya pemilik. Breakout GameIn memakai mekanik
ketiga yang **tidak dimiliki keduanya**:

1. Tiap brick hancur menambah **1 charge** (maksimum **7**).
2. Saat penuh, paddle menyala dan meter di HUD berdenyut.
3. Charge **tidak otomatis terpakai** — dilepas saat bola menyentuh paddle
   berikutnya. Ini keputusan pemain: lepas sekarang, atau tahan untuk keadaan
   yang lebih baik.
4. Saat lepas, bola menjadi **tembus**: menghancurkan tiap brick yang dilewati
   **sekali** tanpa memantul, sampai kembali ke paddle.

Kenapa ini berfungsi:

- Memberi **hadiah untuk rally panjang** (rally = banyak brick = charge penuh).
- Menciptakan **momen puncak yang terlihat** (bola putih menyala menembus
  barisan) — bukan hanya angka skor naik.
- Menambah **keputusan**, bukan hanya refleks: menahan charge berarti bermain
  aman lebih lama, dan charge hilang saat nyawa berkurang.

Batas desain: satu brick hanya bisa dihancurkan sekali per lintasan
(`pierced` Set per bola). Tanpa ini, sub-step berikutnya masih berada di dalam
brick yang sama dan menghabiskan seluruh HP-nya dalam satu lewatan.

## Angka tuning

Semua rasio terhadap **lapangan**, bukan piksel tetap — supaya 320 px dan
1600 px sama-sama pas.

### Bola

| Parameter | Nilai | Asal |
|---|---|---|
| Radius | `8‰ × lebar lapangan`, dibatasi 4,5–11 px | Breakwall 1,2% diameter |
| Kecepatan dasar | `0,62 × tinggi lapangan` per detik | Neon Drift 0,65×tinggi |
| Skala per level | **+6%** | Neon Drift +5% |
| Percepatan per pukulan | **+2%**, plafon **1,55×** | Neon Drift +2%, 1,6× |
| Sudut luncur | `−90° ± 13,7°` | Neon Drift ±10° |
| Sudut pantul paddle | `hit × 60°` | Neon Drift `hit × π/3` |
| Batas sudut | datar ≥ **0,30** · vertikal ≥ **0,18** (rasio sinus) | lihat catatan |
| Sub-step | `min(16, ceil(jarak / max(3, r×0,7)))` | Neon Drift |
| Batas `dt` | **0,05 s** | Neon Drift |

**Kenapa dua batas sudut.** Versi pertama hanya membatasi sudut terlalu datar.
Hasilnya bola bisa berjalan nyaris lurus **vertikal**, memantul di kolom yang
sudah kosong selamanya — bot hanya menghancurkan 5 brick dalam 34 detik. Dengan
batas vertikal 0,18, bola selalu bergeser kolom.

### Paddle

| Parameter | Nilai | Asal |
|---|---|---|
| Lebar | **20%** lebar lapangan | Breakwall 12,5%, Neon Drift 15% |
| Tinggi | `4% × tinggi`, dibatasi `5,5% × lebar`, min 17 px | — |
| Posisi Y | **89,5%** tinggi | Neon Drift 85% |
| Kecepatan keyboard | `2,1 × lebar lapangan` per detik | dikalibrasi ulang |
| Menyusul target | `lerp = min(1, dt × 26)` | Neon Drift 28 |

Lebar dinaikkan dari 15% → 20% karena di portrait lapangan sangat jangkung;
paddle 15% terasa seperti jarum. Tinggi dibatasi oleh **lebar** (bukan tinggi)
supaya di layar jangkung paddle tidak jadi pita raksasa.

### Brick

| Parameter | Nilai |
|---|---|
| Kolom | **13** (landscape) · **9** (portrait) |
| Celah | `3,5‰ × lebar lapangan` |
| Margin samping | `1,8% × lebar lapangan` |
| Tinggi brick | `0,60 × lebar brick` |
| Top offset | `5,5% × tinggi lapangan` |
| Radius sudut | `0,16 × tinggi brick` |

Pola level ditulis 13 kolom, lalu **dipotong simetris dari tengah** untuk
portrait (`cropRows`). Dengan begitu satu definisi level bekerja di dua
orientasi, dan bentuk pola tetap terbaca.

### Boost

| Nama | Efek | Durasi | Merugikan |
|---|---|---|---|
| Lebar | paddle ×1,35 | 12 s | tidak |
| Ganda | +2 bola | — | tidak |
| Lambat | bola ×0,72 | 10 s | tidak |
| **Sempit** | paddle ×0,70 | 10 s | **ya** |

Peluang drop **12%** per brick hancur (Neon Drift 0,12). Bobot: Lebar 30%,
Ganda 25%, Lambat 25%, **Sempit 20%** — yang merugikan paling jarang supaya
tidak jadi hukuman terus-menerus. Warna Sempit **oranye peringatan**, bukan
lime, jadi bisa dibaca sebelum ditangkap.

### Skor

| Kejadian | Poin |
|---|---|
| Brick (per HP hancur) | 10 × combo |
| Combo | +0,2× per brick tanpa menyentuh paddle, maks **5×** |
| Level selesai | 100 × nomor level |
| Boost ditangkap | 25 |
| Bonus tamat | 250 × nyawa tersisa |

## Visual

### Material

Batu bukan kotak warna. Tiap brick punya:

- gradien badan 3 titik (atas → tengah → bawah),
- **bevel atas** terang + **bevel bawah** gelap → terbaca sebagai balok,
- butir permukaan (10+ per brick) dari hash deterministik,
- **retak memancar** dari tepi dengan belokan tajam,
- sudut terkikis pada sebagian brick,
- lumut tipis di sudut bawah.

### Kekerasan terbaca dari material

| HP | Nada | Arti |
|---|---|---|
| 1 | lumut hijau `#7C9455` | sekali hancur |
| 2 | amber `#96793F` | dua kali |
| 3 | karat `#96543F` | tiga kali |

Ini pelajaran Breakwall: **warna = kekerasan**, pemain belajar tanpa teks.
Tiap tingkat punya 3 varian tipis supaya brick bersebelahan tidak identik.

### Palet

| Peran | Nilai |
|---|---|
| Batu dasar | `#1D2219` |
| Batu tengah | `#272D21` |
| Batu dalam | `#12150F` |
| Lime GameIn | `#C6F24E` |
| Bola | `#F4FFC8` → `#DFFF7A` |
| Paddle | `#5A6748` → `#1E2619` |
| Peringatan | `#FF9F45` |
| Teks | `#F3F6EF` |

### Performa

Latar dibakar **sekali** per layout ke offscreen canvas. Sprite brick di-cache
per (HP, ukuran, varian). Terukur **0,192 ms/frame** untuk `update + draw`
(120 frame, 56 brick).

## Kontras terukur (dari piksel canvas, ambang WCAG non-teks 3,0)

| Pasangan | Rasio | Status |
|---|---|---|
| Brick `#667E48` vs latar `#1F231A` | **3,53 : 1** | lolos |
| Paddle `#97BA41` vs latar | **7,17 : 1** | lolos |
| Bola `#BAEA46` vs latar | **11,38 : 1** | lolos |
| Brick vs bola | **3,22 : 1** | lolos |

Bola diberi **cincin gelap** supaya tetap terpisah dari brick seterang apa pun.

## Kontrol

Papan memakai ukuran bermain sejak layar pembuka. Ketuk papan atau tekan
Spasi untuk meluncurkan bola. Pencarian dan menu menjeda sesi, termasuk
saat berganti level. Memulai ulang sesi aktif memerlukan konfirmasi.

| Input | Aksi |
|---|---|
| Tetikus / sentuh (gerak) | paddle mengikuti posisi |
| Klik / sentuh | luncurkan bola |
| `←` `→` / `A` `D` | geser paddle |
| `Spasi` | luncurkan / mulai |
| `P` / `Esc` | jeda |
| `R` | ulang |
| `M` | bisukan |

## Batas yang disengaja

- **Satu mode**, 5 level, tanpa mode endless.
- Tidak ada boss (itu milik Neon Drift, tidak diadaptasi).
- Tidak ada penyimpanan progres antar sesi — hanya skor terbaik.
- Aset Google/referensi **tidak** disalin; hanya angka dan pola teknis.

## Yang belum terverifikasi

- Belum dimainkan manusia (pengujian lewat bot + skrip otomatis).
- Audio belum didengar — browser headless tidak memutar suara.
- Belum diuji di HP fisik; hanya emulasi viewport.
- Sentuh belum diuji jari nyata; belum diuji Safari/Firefox.
- DPR 2 belum teruji (headless memakai DPR 1).
