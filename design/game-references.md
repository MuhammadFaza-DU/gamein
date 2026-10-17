# Game References — Main

Catatan untuk fase Back End / implementasi Main. Belum ada kode yang ditulis.

## Aturan

- Hanya memakai referensi berlisensi MIT/Apache/CC yang jelas.
- Jangan menyalin aset (sprite, suara, font) dari repo referensi.
- Adaptasi mekanik dan struktur kode, lalu tulis ulang agar cocok dengan token GameIn.
- Simpan atribusi di `THIRD_PARTY_NOTICES.md` sebelum rilis.
- Biaya tetap Rp0. Tidak ada layanan berbayar.

## Kandidat

### Snake

| Kandidat | Lisensi | Catatan |
|---|---|---|
| `patorjk/JavaScript-Snake` | MIT | Paling matang. 597 stars, 265 commit. Struktur vanilla JS, cocok untuk dipelajari. |
| `gamedolphin/javascript_snake` | MIT | Memakai Phaser. Berguna kalau ingin engine, tetapi menambah dependency. |
| `varshney-himanshu/snake-game-js` | MIT | Vanilla JS, clean architecture. Lebih kecil dan mudah dibaca. |

Rekomendasi: `patorjk/JavaScript-Snake` sebagai referensi utama, lalu tulis ulang loop, input, dan render dengan token GameIn.

### Breakout

| Kandidat | Lisensi | Catatan |
|---|---|---|
| `SaraSanchezL/2D-breakout-game` | MIT | Canvas murni, sederhana, mudah diadaptasi. |
| `jakesgordon/javascript-breakout` | Perlu verifikasi LICENSE | Arsitektur game state dan collision bagus. Cek LICENSE sebelum dipakai. |
| MDN 2D Breakout tutorial | CC-BY-SA 2.5 | Referensi mekanik dan tutorial, bukan kode produksi. |

Rekomendasi: `SaraSanchezL/2D-breakout-game` untuk baseline MIT. Pelajari collision dan level dari MDN.

### Memory Match

| Kandidat | Lisensi | Catatan |
|---|---|---|
| `taniarascia/memory` | MIT (verifikasi LICENSE) | Plain JavaScript, struktur kartu dan flip sederhana. |
| `Rayhatron/memory-game` | Perlu verifikasi | Cocok untuk melihat alur matching dan accessibility. |
| Tutorial Marina Ferreira | Perlu verifikasi | Referensi pola flip dan lock board. |

Rekomendasi: `taniarascia/memory` sebagai baseline, lalu tambahkan keyboard navigation dan state GameIn.

## Rencana adaptasi

1. Pilih satu repo per game, catat commit hash dan LICENSE.
2. Baca source langsung. REA hanya dipakai jika yang tersedia hanya build/demo tanpa source.
3. Tulis ulang kode agar memakai token warna, tipografi, dan komponen GameIn.
4. Tambahkan kontrol keyboard, pause, restart, dan reduced motion.
5. Tambahkan attribution di `THIRD_PARTY_NOTICES.md`.
6. Uji di browser dan perangkat sentuh sebelum rilis.

## TODO setelah game jadi

- [ ] Ganti cover prosedural Snake, Breakout, Memory Match di **Arcade hub** (`06 Arcade Hub`) dengan screenshot game asli atau artwork final.
- [ ] Ganti cover prosedural di **Arcade mobile** (`20 Arcade / Mobile`) — karena memakai komponen yang sama, cek apakah sudah ikut terupdate.
- [ ] Ganti art di **game shell** (`07 Snake`, `08 Breakout`, `09 Memory`) dan **fullscreen** (`25`, `30`, `31`).
- [ ] Pastikan rasio cover konsisten (landscape 16:9 atau 4:3) dan tidak pecah di mobile.
- [ ] Simpan screenshot final di `design/images/arcade/` dan catat sumbernya.

Catatan: cover prosedural saat ini **bukan bug**. Itu placeholder yang disengaja karena game belum dibangun. Jangan lupa diganti sebelum rilis.

## Belum diputuskan

- Apakah game memakai canvas 2D murni atau library.
- Apakah skor disimpan di localStorage atau hanya sesi.
- Apakah ada sound. Jika ada, harus aset berlisensi jelas.
