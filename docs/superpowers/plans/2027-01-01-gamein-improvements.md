# GameIn Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tuntaskan 75 butir audit, termasuk 74 A–I dan enam artikel dalam dua bahasa, lalu verifikasi hasil yang akan dipublikasikan.

**Architecture:** Pertahankan situs statis. Bagikan fungsi murni antara render Astro dan skrip browser, simpan naskah UI dalam kamus bahasa, dan terapkan koreksi bersumber melalui pipeline Python. Uji lima gelombang pada satu branch.

**Tech Stack:** Astro 7, TypeScript, Tailwind CSS, Vitest, Python, Cloudflare Pages.

**Spec:** [Desain dan nomor temuan asli](../specs/2026-12-30-gamein-74-improvements-design.md)

## Global Constraints

- Node 26.15.0, npm 11.21.3, `npm ci` dari lockfile. Tanpa paket baru atau peningkatan mayor.
- `feat/gamein-74-improvements` dari `8688c99` di worktree terpisah. Satu sesi utama. Hanya lakukan tindakan Git, publikasi, dan pemulihan yang mendapat izin khusus.
- Pertahankan 1.496 ID dan slug, data awal, kutipan, label bahasa, dan keputusan penggunaan thumbnail. Jangan menerjemahkan otomatis ringkasan Indonesia.
- Penulisan UI di `src/i18n/id.ts` dan `src/i18n/en.ts`. Ikuti 74 A–I sejak perubahan pertama.
- Pertahankan Jelajah Era, gerak sinematik yang diterima, palet, Bricolage Grotesque, Hanken Grotesk, menu bawah, dan menu samping HP.
- Lokalkan bukti di `docs/qa-lokal/2027-01-01/` setelah memastikan direktori dikecualikan. Catat penggunaan sumber dan kuota. Hentikan permintaan tambahan di batas yang disetujui.
- Untuk tiap tugas, catat kondisi gagal awal, jalankan tes setelah perubahan, tinjau diff dan berkas baru. Pertahankan tes lama yang masih berlaku. Gabungkan perubahan hanya setelah pemeriksaan akhir.

## Review Focus

1. Kembali dari detail dengan alamat asing atau parameter rusak tidak boleh meninggalkan situs (T2).
2. Ketikan saat indeks terlambat atau gagal harus menghasilkan pilihan terakhir (T2).
3. Thumbnail dari cache bisa gagal sebelum skrip terpasang (T3).
4. Batal mengulang tahap setelah membuka satu kartu tidak boleh menghilangkan progres (T6).
5. Pergantian bahasa pada artikel tanpa pasangan tidak boleh memilih artikel lain (T9).

---

## Gelombang 1: Katalog

### Task 1: Pencarian dan Pembeda Edisi (23–27, 40)

**Berkas:** `src/lib/filter-core.ts`, `src/lib/filter-url.ts`, `src/lib/collections.ts`, `src/lib/card-markup.ts`, `src/components/search/SearchOverlay.astro`, `src/components/catalog/CatalogView.astro`, `src/components/eve/CollectionView.astro`, `tests/catalog.test.ts`, `tests/filter-url.test.ts`, `tests/card-markup.test.ts`.

**Antarmuka:** Gunakan `normalizeText` dan `FilterState`. Tambahkan `canonicalPlatform(value: string): string`, `categorySuggestions(q: string, facets: Facets): {kind: 'g'|'t'|'p', value: string}[]` dan `editionLabel(slug: string): string` di modul tanpa dataset.

- [ ] Tambahkan tes `expect(canonicalPlatform('ps4')).toBe('PlayStation 4')`, `expect(canonicalPlatform('Windows')).toBe('Microsoft Windows')`, dan `expect(categorySuggestions('Puzz', facets)).toContainEqual({kind:'g',value:'Puzzle'})`. Bandingkan slug alias, hasil 1950/1990/1990-an, serta kedua pasangan Sonic.
- [ ] Jalankan `npm test -- -t "alias|edition|suggestion"` dan pastikan tes baru gagal pada perilaku lama.
- [ ] Satukan nama asli, nama tampilan, dan alias sebelum validasi platform. Gunakan kecocokan kategori persis untuk hasil dan awalan minimal dua karakter untuk saran. Pisahkan pilihan tahun persis dan dekade.
- [ ] Gunakan pembeda yang sama di kartu dan pencarian cepat. Dahulukan genre yang cocok dengan filter atau kueri tanpa mengubah data sumber.
- [ ] Ulangi tes dan cocokkan slug Windows 1.034, PS4 376, Puzzle 80, dan 17 hasil dengan genre sekunder. Uji direktori dan Ctrl+K.

### Task 2: Konteks, Pemulihan, dan URL (7–8, 30, 35–36, 39, 61)

**Berkas:** `src/pages/[lang]/index.astro`, `src/pages/[lang]/katalog/[slug].astro`, `src/components/catalog/{CatalogView,FilterBar,FilterPanel}.astro`, `src/components/search/SearchOverlay.astro`, `src/lib/{paths,filter-url}.ts`, `tests/{paths,filter-url}.test.ts`.

**Antarmuka:** Tambahkan `catalogReturn(raw: string | null, lang: Lang): string | null` dan pisahkan koreksi tahun dari `RecoverResult.invalid`. Gunakan T1 untuk alias.

- [ ] Uji `expect(catalogReturn('//example.com/id/katalog/', 'id')).toBeNull()` dan `expect(catalogReturn('/id/katalog/?g=Puzzle&page=2','en')).toBe('/en/katalog/?g=Puzzle&page=2')`. Uji `?g=Puzzle&g=Shooter`, koma pada nama Java, serta genre salah dengan rentang terbalik.
- [ ] Reproduksi di browser: tahan indeks, ketik Galaga lalu Tennis for Two, balas 503, pilih Coba Lagi. Catat kueri dan fokus. Jalankan `npm test -- -t "catalogReturn|recoverFilter|parseFilter"` untuk melihat kegagalan awal.
- [ ] Jadikan Filter pengirim formulir dengan `panel=1`. Konsumsi penanda sesudah panel terbuka. Pertahankan pilihan saat Esc. Pisahkan tiga aksi pembersihan dalam desain.
- [ ] Terapkan pemulihan kedua indeks, periksa struktur respons, dan render kueri terbaru. Saat menuju detail sertakan konteks katalog terenkode. Bangun kembali tujuan dari rute dan parameter yang diizinkan saja.
- [ ] Ulangi tes hingga lulus. Uji input terakhir memberi satu hasil, Esc, Back, alih bahasa, muat ulang, paginasi statis, dan tautan detail langsung tanpa konteks.

### Task 3: Koleksi dan Gambar Gagal (41, 43–47)

**Berkas:** `src/components/eve/CollectionView.astro`, `src/lib/{pagination,card-markup}.ts`, `src/layouts/PublicLayout.astro`, `tests/{pagination,card-markup}.test.ts`.

**Antarmuka:** `pageRange(page: PageResult<unknown>): {first:number,last:number,final:boolean}` memakai `PAGE_SIZE` 20. Gunakan sampul prosedural kartu yang ada.

- [ ] Uji `expect(pageRange(paginate(Array(227),2))).toEqual({first:21,last:40,final:false})`, halaman 12 menghasilkan 221–227, dan nol item tanpa penutup. Pastikan `npm test -- -t pageRange` gagal sebelum implementasi.
- [ ] Gunakan rentang untuk daftar dan batasi penutup serta saran pada halaman terakhir. Pisahkan jumlah dan urutan direktori dari jumlah game. Hitung rentang tahun dari pilihan aktual.
- [ ] Sediakan pengganti di bingkai gambar yang sama. Tangani `error` pada gambar dinamis serta `complete && !naturalWidth` saat inisialisasi tanpa mengulang permintaan.
- [ ] Ulangi tes dan gagalkan gambar pertama sebelum skrip serta setelah perubahan filter. Pastikan tautan dan ukuran tetap. Periksa halaman 2, 12, dan koleksi tunggal.

## Gelombang 2: Responsif dan Aksesibilitas

### Task 4: Navigasi dan Ruang Baca (9–10, 13, 16–21, 58, 63–64, 68)

**Berkas:** `src/components/chrome/{TopBar,Sidebar,BottomNav,MobileDrawer,Wordmark}.astro`, `src/components/eve/EraExplorer.astro`, `src/layouts/PublicLayout.astro`, `src/pages/[lang]/{index,katalog/[slug],baca/index,baca/[slug]}.astro`, `src/styles/{global,typography}.css`, `tests/explore.test.ts`.

**Antarmuka:** Pertahankan `data-era`, `data-mobile-nav`, dan `data-article-progress`. Ukur isi `.article-body` terhadap area terlihat setelah mengurangi navigasi tetap.

- [ ] Di pratinjau awal, simpan hasil `menu.right <= innerWidth`, `year.bottom <= title.top` dan `progress === 1` pada akhir Galaga. Konfirmasi kegagalan dari audit pada teks 200% dan 320 px.
- [ ] Alihkan bersama semua kontrol navigasi pada 1.024 px. Sediakan logo ringkas, jarak aman fokus, tombol tepi rak, kisi pilihan 4/2 kolom, dan rak HP.
- [ ] Susun kelompok judul dan isi agar dapat membungkus. Tampilkan daftar platform panjang selebar konten. Tempatkan teks Baca di permukaan stabil.
- [ ] Hitung progres dari batas isi, tangani isi pendek, gulir balik, perubahan ukuran, dan gambar terlambat.
- [ ] Ulangi tiga pemeriksaan, cek 33 platform SimCity, kedua sisi breakpoint 768/1.024, kontras 4,5:1 atau 3:1 untuk teks besar, dan sasaran minimal 44 × 44 px.

### Task 5: Fokus dan Input (28–29, 32–34, 37–38, 42)

**Berkas:** `src/components/catalog/{CatalogView,FilterBar,FilterPanel}.astro`, `src/components/search/SearchOverlay.astro`, `tests/explore.test.ts`.

**Antarmuka:** Pertahankan `setPanelOpen`, `focusResults`, dan `data-group-toggle`. Gunakan status hasil tunggal dan dua input tahun yang disinkronkan dengan `FilterState`.

- [ ] Reproduksi `document.activeElement === document.body` setelah menghapus Puzzle dan transformasi ikon yang sama saat grup dibuka/ditutup.
- [ ] Kembalikan fokus ke pilihan terdekat, Filter, atau status pemulihan. Sinkronkan panah dengan `aria-expanded`, lewati grup tertutup, dan pertahankan status visual pada gerak minimal.
- [ ] Rapatkan kontrol dan pesan kosong. Sinkronkan input angka dengan pegangan tahun saat nilai dikonfirmasi. Sesuaikan bantuan berdasarkan input terakhir dan umumkan jumlah setelah jeda ketik.
- [ ] Uji Tab, Shift+Tab, Esc, nol hasil, batas sama/bersilang, perubahan cepat, dan pergantian sentuh ke keyboard. Pastikan hasil dan URL cocok, tanpa fokus tersembunyi.

### Task 6: Kontrol Tiga Permainan (70–73)

**Berkas:** `src/components/game/{Hud,Overlay,BoardFrame}.astro`, `src/pages/[lang]/arcade/[slug].astro`, `src/games/{snake,breakout,memory}/index.ts`, `src/games/memory/engine.ts`, `src/games/controls.ts` (baru), `tests/{games,memory}.test.ts`.

**Antarmuka:** `pauseAction(phase:'ready'|'playing'|'paused'|'over'|'error'): 'pause'|'resume'|null` dan `needsStageConfirm(opened:boolean,pairs:number,timed:boolean):boolean`.

- [ ] Tambahkan `expect(pauseAction('ready')).toBeNull()`, `expect(pauseAction('paused')).toBe('resume')`, `expect(needsStageConfirm(true,0,false)).toBe(true)` dan cek fase lainnya. Jalankan `npm test -- -t "pauseAction|needsStageConfirm"` untuk melihat kegagalan.
- [ ] Ikat tombol, ikon, status, dan petunjuk ke fase serta metode input. Samakan urutan DOM dan tampilan. Sediakan pengumuman kejadian khusus tiap game tanpa mengungkap simbol kartu tertutup.
- [ ] Lindungi ulang tahap dan reset penuh secara terpisah. Tangani perubahan layar penuh, penolakan, penyimpanan diblokir, dan gerak minimal. Pertahankan logika mesin tanpa DOM.
- [ ] Ulangi tes dan jalankan ronde tiap game. Batalkan ulang setelah kartu pertama. Bandingkan kartu, tahap, waktu, dan skor. Periksa mulai, jeda otomatis, lanjut, selesai, main lagi, serta hasil pemulihan.

## Gelombang 3: Naskah

### Task 7: Indonesia dan Inggris (14, 31, 51, 66, 74 A–I)

**Berkas:** `src/i18n/{id,en,index}.ts`, `src/lib/{format,labels}.ts`, `src/styles/typography.css`, `src/components/{chrome/ThemeToggle,catalog/CatalogView,eve/CollectionView}.astro`, `src/pages/[lang]/{index,baca/index,katalog/[slug],tentang/index,tentang/lisensi}.astro`, `tests/{i18n,labels,summary}.test.ts`. Periksa juga semua pemanggil kamus di `src/`.

**Antarmuka:** Pertahankan `gamesLabel(lang: LabelLang,count:number):string` dan `formatNumber(lang:Lang,value:number):string`. Satu pemformat angka lokal untuk browser dan build.

- [ ] Uji `expect(gamesLabel('id',1496)).toBe('1.496 game')`, `expect(gamesLabel('en',1496)).toBe('1,496 games')`, serta 0/1/2. Periksa `npm test -- -t gamesLabel` dan simpan daftar teks lama.
- [ ] Sunting per fungsi sesuai A–I, termasuk judul browser, teks langsung, label aksesibel, dan kondisi kosong. Hindari perubahan pada kutipan dan nama resmi.
- [ ] Pisahkan hitungan hasil dari rentang, dahulukan bahasa alternatif, dan sembunyikan bagian kosong. Uji Baca pada empat kondisi isi nomor 66.
- [ ] Jalankan `npm test`, periksa hasil render tanpa `1 games`, `1 records`, `From Read`, atau label jalur navigasi Inggris di ID. Periksa keterbacaan dan rata kanan-kiri dengan teks asli.

## Gelombang 4: Data dan Editorial

### Task 8: Koreksi dan Hak Penggunaan (49–50, 52–57, 59–60, 75)

**Berkas:** `research/review_catalog.py`, `research/corrections/editorial.json`, `research/tests/test_review_catalog.py` (baru), `data/enriched/games.json`, `src/lib/{summary,provenance-label,thumbnails}.ts`, `src/pages/[lang]/{katalog/[slug],tentang/index,tentang/lisensi}.astro`, `tests/{summary,provenance-label,dataset-shape}.test.ts`.

**Antarmuka:** `apply_review(games: list[dict], changes: list[dict]) -> list[dict]`. Setiap koreksi mencatat ID, bidang, nilai lama dan baru, URL, tanggal pemeriksaan, alasan, serta bukti kecocokan edisi.

- [ ] Uji `with self.assertRaises(ValueError): apply_review(games, [change_without_source])` dan penolakan ID asing, nilai lama berbeda, serta perubahan slug. Jalankan `python -m unittest research.tests.test_review_catalog` untuk mengonfirmasi kegagalan awal.
- [ ] Inventarisasi seluruh kekosongan, kutipan panjang, konflik, judul ganda, aset aktif, dan hak penggunaan. Periksa dahulu sumber lokal, prioritaskan dua ringkasan kosong, enam artikel, klaim waktu, dan konflik edisi. Simpan catatan per bukti sesuai nomor 75.
- [ ] Terapkan koreksi pada keluaran terpisah. Bandingkan ID, slug, kutipan, cakupan, dan semua perubahan per bidang. Hanya gunakan hasil valid. Biarkan data awal dan snapshot lama utuh.
- [ ] Susun pengantar, kutipan, label tanggal, fakta, peringatan, dan judul tab sesuai bukti. Periksa khusus Hotline Miami, Doom, Sonic, SimCity, Forza Horizon 6, dan perbedaan antara tanggal rilis dan referensi Steam.
- [ ] Jalankan `python -m unittest discover -s research/tests -t .` dan `python -m research.validate_dataset --input data/enriched/games.json --require-sources`. Target nol kesalahan dan hasil koreksi yang bisa direproduksi.

### Task 9: Enam Pasang Artikel (65, 67, 69)

**Berkas:** `src/content.config.ts`, enam berkas `src/content/baca/{colossal-cave-adventure,galaga,minesweeper,nethack,spacewar,tennis-for-two}.md` dan padanannya di `src/content/baca/en/`, `src/lib/articles.ts` (baru), `src/pages/[lang]/{index,baca/index,baca/[slug],katalog/[slug]}.astro`, `scripts/make-sitemap.mjs`, `tests/content.test.ts`.

**Antarmuka:** `articleHref(lang:Lang,slug:string):string` dan `pairedHref(entries:readonly {lang:Lang,slug:string}[],lang:Lang,slug:string):string|null`. Slug publik sama di dua bahasa, ID berkas unik.

- [ ] Perluas pengumpulan berkas tes ke `en/`, uji 12 berkas, enam pasangan unik dengan game yang sama, dan pertahankan pemeriksaan sumber serta judul di kedua bahasa. Uji `expect(pairedHref([], 'en','galaga')).toBeNull()` dan `expect(articleHref('en','galaga')).toBe('/en/baca/galaga/')`. Pastikan `npm test -- -t "pairedHref|articleHref"` gagal.
- [ ] Periksa sumber per klaim, revisi enam naskah sesuai nomor 69, dan tulis tiap versi Inggris dari fakta yang sama. Gunakan judul, deskripsi, tanggal, status, sumber, dan relasi game yang tepat.
- [ ] Hubungkan semua pemanggil melalui slug publik. Tolak pasangan ganda atau tidak ditemukan. Pertahankan draf berlabel `noindex, follow` di luar sitemap. Catat prioritas editorial berikutnya dalam `PRD.md`.
- [ ] Ulangi tes dan buka 12 URL. Uji ID → EN → ID, enam tautan lama, detail terkait, dan skenario tanpa pasangan. Pisahkan status tinjauan naskah dari izin menampilkannya kepada publik.

## Gelombang 5: Karakter Visual dan Rilis

### Task 10: Polesan Halaman (1–6, 11–12, 15, 22, 48, 62)

**Berkas:** `src/styles/{tokens,typography,global}.css`, `src/components/eve/{EraExplorer,CollectionView}.astro`, `src/components/chrome/{TopBar,Sidebar,Footer}.astro`, `src/components/state/{EmptyState,ErrorState}.astro`, `src/pages/[lang]/{404,index,katalog/[slug],tentang/index,tentang/lisensi}.astro`, `src/lib/scenes.ts`, `tests/{explore,tokens,motion}.test.ts`.

**Antarmuka:** Pertahankan `scenes` dengan `decade`, `game`, dan `count`. Pakai slug dari T9 dan relasi game asli untuk konteks tiap era.

- [ ] Uji delapan adegan dan empat alasan editorial: `expect(scenes).toHaveLength(8)` dan periksa keberadaan empat alasan berbeda dalam tiap bahasa. Simpan kondisi visual awal koleksi tunggal dan detail.
- [ ] Sesuaikan fokus gambar, hierarki, aksen, dan permukaan terang. Gunakan maskot pada kondisi pemulihan, susunan khusus satu hasil, serta urutan detail pada nomor 62.
- [ ] Hubungkan pilihan era dengan artikel dan permainan yang relevan. Jika tidak ada relasi, tampilkan pilihan umum. Pertahankan posisi baca dan prioritas navigasi.
- [ ] Jalankan `npm test`. Bandingkan gambar sebelum/sesudah, pergantian era cepat, interupsi, tema, dan gerak minimal. Ulangi pemeriksaan setelah perubahan terakhir.

### Task 11: Regresi dan Publikasi Bersyarat (1–75)

**Berkas:** `README.md`, `PRD.md`, `DESIGN.md`, `docs/qa-lokal/2027-01-01/hasil.md` dan `CHECKPOINTS.md` lokal.

**Antarmuka:** Hasil build `dist/` dan daftar hash berkasnya menjadi acuan preview dan verifikasi live.

- [ ] Selaraskan dokumentasi dengan hasil terukur. Jalankan `npm run check`, `npm test`, suite Python, `npm audit`, `npm outdated`, lalu `npm run build`. Selidiki setiap kegagalan dan pisahkan informasi versi baru dari kerentanan.
- [ ] Setelah build selesai, pindai rute, indeks, canonical, sitemap, tautan, fragmen, dan aset. Bandingkan 5.004 HTML awal dengan hasil baru. Jelaskan setiap selisih dan tolak tujuan hilang.
- [ ] Jalankan `npm run preview -- --host 127.0.0.1 --port 4357` bila port bebas. Uji 798 kondisi awal dan rute baru, dua bahasa, dua tema, enam lebar, pembesaran 200%, keyboard, sentuhan, dan kegagalan. Catat 13 kriteria dan status per temuan, beserta bukti dan batas pengujian.
- [ ] Periksa isi Git termasuk berkas baru, pengecualian lokal, izin artikel, perubahan lain, pemicu publikasi, dan deployment aktif. Tahan rilis jika izin atau hasil penting belum jelas.
- [ ] Sesuai izin rilis, gunakan artefak yang sama dengan preview. Cocokkan ID deployment, status, isi sampel dua bahasa, indeks, aset, 404, dan alur nyata di domain utama. Laporkan perbedaan, risiko tersisa, dan cara pemulihan. Bersihkan hanya bahan sementara milik tugas ini.
