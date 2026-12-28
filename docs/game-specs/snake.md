# Spec — Snake (GameIn)

Turunan dari REA 3 target: Google Snake (patokan), snake-game.io (16 mode),
Neon Serpent (engine). Semua angka di sini **terukur**, bukan perkiraan.
Sumber lengkap: `rea/snake-google/FINDINGS.md`, `rea/snake-game-io/FINDINGS.md`,
`rea/snake-neon-serpent/FINDINGS.md`.

## 1. Papan

| Parameter | Google | snake-game.io | Neon Serpent | **GameIn** |
|---|---|---|---|---|
| Grid | 17 × 15 | 20×7 / 26×9 / 34×13 | 32 × 22 | **21 × 15** |
| Sel | 35 px | 57 / 44 / 33 px | `min(cw/32, ch/22)`, min 10 | dihitung dari viewport |
| Rasio papan | 1,13 : 1 | 2,86 / 2,89 / 2,62 | 1,45 : 1 | **1,40 : 1** |
| Padding | 28 px | 22 px | terpusat | 16–24 px |

**Keputusan:** grid 21 × 15. Lebih lapang dari Google (17×15) tapi tidak
selebar snake-game.io yang terlalu memanjang di desktop.

Ukuran sel: `floor(min((vw − 2·pad) / 21, (vh − chrome) / 15))`, minimum **12 px**.

## 2. Timing

| Parameter | Google | snake-game.io | Neon Serpent | **GameIn** |
|---|---|---|---|---|
| ms/langkah | ≈ 207 | **135** (speed 0) | 132 (classic) | **135** |
| Langkah/detik | 4,83 | 7,41 | 7,58 | **7,41** |
| Percepatan | — | per level | `max(52, dasar − level·9)` per 10 s | lihat §3 |
| Batas `dt` | — | — | 64 ms | **64 ms** |

**Keputusan:** dasar **135 ms**. Google terasa terlalu lambat setelah dimainkan
lama; 135 ms adalah titik yang dipilih snake-game.io dan Neon Serpent secara
independen.

## 3. Kurva kecepatan

Neon Serpent: `stepMs = max(52, 128 − speedLevel × 9)`, `speedLevel` naik tiap 10 detik.

**GameIn:** `stepMs = max(70, 135 − floor(elapsedSec / 10) × 8)`

| Detik | ms/langkah |
|---|---|
| 0 | 135 |
| 10 | 127 |
| 30 | 111 |
| 60 | 87 |
| 80+ | **70** (plafon) |

Plafon 70 (bukan 52) supaya tetap bisa dikendalikan di layar sentuh.

## 4. Input

Tombol Mulai menggerakkan ular ke kanan. Tombol arah juga dapat memulai ronde.
Papan dan tombol arah menyisakan ruang untuk menu bawah. Pencarian dan menu
menjeda permainan. Setelah tabrakan, pemain melihat penyebab dan skor ronde.

| Parameter | Neon Serpent | snake-game.io | **GameIn** |
|---|---|---|---|
| Buffer | **3 langkah** | 1 (`queuedDir`) | **2 langkah** |
| Tolak balik badan | ya | ya | ya |
| Tolak arah sama | ya | — | ya |

**Keputusan:** buffer 2. Cukup untuk belokan cepat (L), tidak membuat pemain
kehilangan kendali seperti buffer 3.

## 5. Gerak & render

- **Interpolasi wajib.** Google Snake: 40% sampel menunjukkan gerak sub-piksel.
  Neon Serpent menyimpan `prev` per segmen. Tanpa ini game terasa "patah".
- `prev` diperbarui tiap langkah; render `lerp(prev, cell, t / stepMs)`.
- `requestAnimationFrame` untuk render, akumulator untuk langkah logika.

## 6. Makanan

| Jenis | Bobot | Efek | TTL |
|---|---|---|---|
| apel biasa | 60 | +1 panjang, +10 skor | — |
| emas | 17 | +3 skor ×5 | 14 s |
| buah langka | 15 | +1 panjang, +25 skor | 16 s |
| berpindah | 12 | bergerak tiap 420 ms | — |
| berbatas waktu | 12 | hilang setelah 9 s | 9 s |
| misteri | 11 | efek acak | — |
| pelangi | 10 | +2 panjang | — |
| **racun** | 9 | −1 panjang (bukan mati) | — |
| bom | 6 | −3 panjang | — |
| berlian | 5 | +50 skor | 12 s |

Bobot diadaptasi dari Neon Serpent. **Racun tidak langsung mematikan** —
beda dari referensi, supaya pemain pemula tidak frustrasi.

Jumlah apel di papan: **3** (bukan 1 seperti Google). Google memakai 1 karena
papan kecil; papan 21×15 butuh 3 agar tidak terasa kosong.

## 7. Aturan kematian

| Kejadian | Hasil |
|---|---|
| Menabrak dinding | mati |
| Menabrak badan sendiri | mati |
| Menabrak ekor yang **sedang bergerak** | **selamat** (aturan klasik) |
| Papan penuh | **menang** |
| Racun | −1 panjang, minimum 3 |

Aturan ekor: `cells.length − (grow > 0 ? 0 : 1)` — ekor yang akan pergi tidak
dihitung sebagai tabrakan.

## 8. Skor

```
apel biasa      +10
buah langka     +25
emas            +10 × 5
berlian         +50
setiap 5 apel   bonus +50 (combo)
```

Skor terbaik disimpan per `localStorage` kunci `gamein-snake-best`.

## 9. Palet (dari token GameIn)

| Peran | Nilai |
|---|---|
| Rumput — dasar | `#122616` |
| Rumput — petak terang | `#1B3A20` |
| Rumput — petak gelap | `#16301A` |
| Rumput — helai terang | `rgba(146, 208, 96, 0.16)` |
| Rumput — helai gelap | `rgba(6, 22, 10, 0.30)` |
| Bingkai papan | `#2E3A2C` |
| Ular — kepala | `#C6F24E` |
| Ular — badan atas | `#C8F055` |
| Ular — badan tengah | `#A6DC3C` |
| Ular — badan bawah | `#6FA424` |
| Apel | `#FF5C5C` |
| Emas | `#FFC65C` |
| Racun | `#8B5CF6` |
| Teks | `#F3F6EF` |

Latar memakai **rumput prosedural**: petak dua nada (selisih ~5 per kanal, pola
kotak-kotak kontras rendah seperti Google Snake & snake-game.io) + 3 helai
rumput per sel + klover sesekali. Semua posisi helai ditentukan **hash
deterministik**, jadi tidak "bergetar" antar frame. Dibakar sekali ke offscreen
canvas per layout — terukur **0,08 ms/frame**.

Kontras terukur: ular vs rumput **5,46:1**, apel vs rumput **3,12:1**
(keduanya lolos ambang non-teks WCAG 3,0).

## 10. Aset

**Semua digambar kode (SVG/path), bukan file gambar.** Mengikuti Pair Up:
simbol prosedural + cache.

| Aset | Cara |
|---|---|
| Kepala ular | path: lingkaran + 2 mata + pupil |
| Badan ular | rounded rect per segmen, gradien |
| Apel | path: lingkaran + tangkai + daun |
| Mata berkedip | skala Y mata 0 → 1 dalam 120 ms, peluang per langkah |
| Lidah | path 2 garis, muncul 180 ms, peluang per langkah |

**Peluang kedip/julur per langkah** (bukan timer tetap) — pola snake-game.io.

## 11. Audio (Web Audio API, sintesis)

| Kejadian | Bunyi |
|---|---|
| makan | sine 660 → 880 Hz, 80 ms, decay cepat |
| mati | sawtooth 220 → 60 Hz, 400 ms |
| menang | arpeggio 3 nada (523, 659, 784) |
| belok | klik pendek 1200 Hz, 20 ms, volume 0.05 |

Semua dibuat saat runtime. **Nol file audio.** Mute tersimpan di
`localStorage` kunci `gamein-snake-muted`.

## 12. Aksesibilitas

- `prefers-reduced-motion`: matikan interpolasi (langsung lompat per sel),
  matikan partikel, matikan shake.
- Keyboard penuh: panah + WASD, `P`/`Escape` pause, `R` restart, `M` mute.
- `aria-live="polite"` untuk skor.
- Target sentuh ≥ 44 px untuk tombol kontrol.

## 13. Yang TIDAK diambil dari referensi

- Aset sprite Google (IP Google — dilarang).
- Mekanik 16 mode snake-game.io (di luar scope: satu mode).
- Skin/koin/meta-progression Neon Serpent.
- Nama, logo, atau wordmark mana pun.
