# GameIn Design System

Kanvas awal `../design.pen` disetujui pada 18 Oktober 2026.
Lihat [pedoman desain aktif](../DESIGN.md) untuk perubahan setelah persetujuan,
termasuk navigasi bawah di ponsel. Implementasi berada di `src/`.

## Peta canvas

| Board / Screen | Isi |
|---|---|
| Foundations | Token warna, tipografi, spacing, radius, motion, kontras, ikon placeholder, cover |
| Brand | Aturan wordmark, app icon, karakter Kai, backdrop molekul |
| Component library | Button, chip, badge, field, nav item, card, state, chrome, rails |
| Cards and states | Kartu game, featured, editorial, empty, loading, error |
| Chrome and rails | Top bar, sidebar, footer, decade rail, filter bar, section header |
| Game components | HUD, board frame, overlay start, overlay pause |
| Mobile components | Top bar, bottom nav, filter sheet, nav drawer, footer |
| 01–10 | Home dark, Catalog, Detail, Baca index, Baca article, Arcade hub, Snake, Breakout, Memory, Home light |
| 11–13 | Home, Catalog, Detail mobile |
| 14–18 | About, 404, Search overlay, Catalog filter open, Home EN |
| 19–20 | Baca mobile, Arcade mobile |
| 21–24 | Collection Dekade, Genre, Tema, Platform |
| 25 | Snake fullscreen |
| 26–27 | Catalog light, Detail light |
| 28–29 | Catalog EN, Detail EN |
| 30–31 | Breakout fullscreen, Memory fullscreen |

## Aturan aset

- Pemilik proyek memilih thumbnail resmi untuk katalog dan menerima risiko lisensi yang belum diverifikasi. `thumbnail-manifest.json` memuat 21 entri sampel. Periksa sumber dan izin penggunaan per gambar sebelum menambah atau mendistribusikan aset.
- `src/lib/thumbnails.ts` mendahulukan gambar di `src/assets/thumbs/`, lalu gambar sampel di `src/assets/games/` bila tersedia.
- Dari 1.495 berkas thumbnail, katalog menampilkan 1.491. Empat gambar yang meragukan dan satu entri tanpa gambar memakai sampul prosedural. Atribusi di manifest sampel hanya berlaku jika gambar sampel itu yang ditampilkan.
- `design/images/` hanya referensi lokal dan di-gitignore. Jangan distribusikan ulang sebelum lisensi dan atribusi diverifikasi.
- Screenshot lama dari Wikipedia/Wikimedia dapat berstatus non-free. Cek lisensi per file sebelum deploy publik.
- Jangan memakai aset dari repo game referensi. Hanya mekanik dan struktur kode yang boleh diadaptasi.

## Prompt brand

Lihat `design/brand-prompts.md` untuk prompt Recraft: logo lockup, app icon, character sheet, dan set ikon UI.

## Referensi game

Lihat `design/game-references.md` untuk kandidat open-source Snake, Breakout, dan Memory Match beserta lisensinya.

## Token inti

- Latar gelap `#0B100D`, permukaan `#111713`, permukaan aktif `#18211B`, latar terang `#F6F8F2`.
- Aksen `#C6F24E`, teks aksen pada tema terang `#567015`.
- Display: Bricolage Grotesque. Body: Hanken Grotesk.
- Radius kartu 14 px dan chip 10 px. Skala jarak berbasis 4 px.
- Durasi gerak: 120, 180, 240, dan 400 ms. Hormati `prefers-reduced-motion`.
- Nilai lengkap ada di [token CSS](../src/styles/tokens.css) dan [pedoman desain](../DESIGN.md).
