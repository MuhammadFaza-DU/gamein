# GameIn Design System

Canvas: `design.pen`  
Status: menunggu approval user. Belum ada kode Front End.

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

- Thumbnail resmi dipakai di seluruh katalog setelah user memilih kualitas visual di atas verifikasi lisensi. Risiko lisensi ditanggung user; ini bukan klaim bahwa semua aset aman secara hukum.
- Jika tidak ada thumbnail resmi, kartu memakai cover prosedural (bars/orbit/signal).
- `design/images/` hanya referensi lokal dan di-gitignore. Jangan distribusikan ulang sebelum lisensi dan atribusi diverifikasi.
- Screenshot lama dari Wikipedia/Wikimedia dapat berstatus non-free. Cek lisensi per file sebelum deploy publik.
- Jangan memakai aset dari repo game referensi. Hanya mekanik dan struktur kode yang boleh diadaptasi.

## Prompt brand

Lihat `design/brand-prompts.md` untuk prompt Recraft: logo lockup, app icon, character sheet, dan set ikon UI.

## Referensi game

Lihat `design/game-references.md` untuk kandidat open-source Snake, Breakout, dan Memory Match beserta lisensinya.

## Token inti

- Ink `#0B100D`, surface `#111713`, raised `#1A231C`, paper `#F6F8F2`.
- Lime `#C6F24E`, lime deep `#567015`.
- Display: Bricolage Grotesque. Body: Hanken Grotesk.
- Radius: 8 kontrol, 12 kartu, 16 panel. Spacing: skala 4 px.
- Motion: 160 ms hover, 180 ms palette, 240 ms theme, 400 ms shared cover.
- Reduced motion wajib.

## Catatan

- Canvas belum disetujui. Jangan menulis kode sebelum `APPROVE`, `SETUJU`, atau `LANJUT`.
- File `design.pen` di disk masih 96 byte dan belum berubah selama sesi. Persistensi canvas belum terverifikasi.
