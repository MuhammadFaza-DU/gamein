# Desain Penyempurnaan GameIn: 75 Temuan Audit

- **Tanggal:** 30 Desember 2026
- **Dasar:** Audit tampilan, perilaku, dan isi pada 30 Desember 2026.
- **Titik awal:** `8688c99` (`stable-2026-12-29-v1`)
- **Status:** Rancangan disetujui untuk rilis terpadu 1 Januari 2027.

## Tujuan Pengunjung

GameIn perlu terasa sebagai tempat untuk menjelajah sejarah permainan dengan
percaya diri. Pengunjung harus bisa menemukan game, memahami konteksnya,
memainkan mini-game, dan mengetahui asal data tanpa tersandung oleh filter yang
hilang, teks yang bertumpuk, status yang ambigu, atau klaim yang lebih kuat
daripada buktinya.

Nomor 1–74 mengikuti daftar audit. Nomor 74 memiliki sembilan
bagian penulisan. Sumber dan lisensi, yang juga masuk kesepakatan, bernomor 75
di daftar asli. Nomor tetap mengikuti audit meski urutan pengerjaannya berbeda.
Angka temuan menggambarkan kondisi awal. README mencatat cakupan versi terbaru.

## Sasaran

- Menjaga rasa Jelajah Era: hijau-lumut, aksen lime, tipografi Bricolage
  Grotesque dan Hanken Grotesk, komposisi yang tenang, serta gerak yang halus
  dan terasa saat memang membantu orientasi.
- Membuat katalog, pencarian, filter, koleksi, paginasi, dan tautan kembali
  mempertahankan konteks pengguna.
- Membuat semua halaman tetap terbaca dan dapat digunakan pada 320 px,
  375 px, 390 px, 768 px, 1.280 px, 2.560 px, serta pembesaran teks 200%.
- Membuat kontrol dan status dapat dipahami dengan pointer, keyboard,
  pembaca layar, dan sentuhan.
- Menyajikan ringkasan, artikel, fakta, sumber, status draf, serta lisensi
  dengan batas klaim yang dapat dibuktikan.
- Membuat tiga mini-game memiliki fase, kontrol, status, pemulihan, dan
  pengumuman yang konsisten.
- Menyediakan bukti untuk setiap perbaikan sebelum deployment.

## Di Luar Cakupan

- Mengganti identitas visual GameIn, font utama, navigasi bawah ponsel, atau
  susunan pilar tanpa persetujuan pemilik proyek.
- Menambahkan data faktual, tanggal, pengembang, penerbit, tema, platform,
  ringkasan, gambar, atau klaim lisensi tanpa sumber yang dapat ditelusuri.
- Menerbitkan artikel draf secara otomatis hanya agar jumlah konten bertambah.
- Menganggap pemeriksaan Chromium sebagai bukti untuk HP fisik, Safari,
  Firefox, pembaca layar nyata, atau mutu audio.
- Mengubah `data/games.json` atau identitas game dan slug tanpa alasan data yang
  terdokumentasi serta uji seluruh rute yang terdampak.
- Menjadikan gerak sebagai satu-satunya penanda status.

## Batas Mutu

- Jangan mengurangi ukuran teks atau menyembunyikan isi untuk membuat layout
  tampak muat.
- Jangan menampilkan bahasa fallback seolah-olah merupakan bahasa halaman.
- Jangan menampilkan “live”, “terbit”, “tersimpan”, atau “terverifikasi” tanpa
  bukti dari proses yang sesuai.
- Jangan menambah overlay, kartu, lencana, gradien, atau animasi dekoratif yang
  berebut perhatian dengan judul, game, dan tindakan utama.
- Jangan menutup alur pengguna dengan animasi yang tidak dapat diinterupsi.
- Jangan menyatakan seluruh situs lolos hanya karena sampel yang diperiksa
  bersih.

## Batas Pelaksanaan

- Proyek tetap memakai Astro 7, TypeScript, Tailwind CSS, Vitest, dua bahasa
  `id` dan `en`, serta paket yang sudah ada.
- Node yang dipakai adalah 26.15.0 dan npm 11.21.3.
- Gunakan branch lokal `feat/gamein-74-improvements` dari `8688c99`
  di worktree terpisah hingga pemeriksaan akhir selesai.
- Data asli dan aset lokal digunakan sejak pengembangan sampai browser
  regression.
- Khusus rilis ini, pengujian pratinjau dan pemeriksaan akhir dilakukan oleh
  pelaksana. Cakupan publikasi mencakup enam pasang artikel berlabel draf.
  Status terbit tetap memerlukan tinjauan editorial.

## Pilihan Pelaksanaan

### A. Satu perubahan besar lalu satu putaran verifikasi

Semua bug, data, artikel, dan polesan dikerjakan sekaligus. Cara ini
meminimalkan perpindahan konteks, tetapi sulit menunjukkan perubahan mana yang
memperbaiki regresi dan membuat kegagalan data menghalangi pemeriksaan UI.

### B. Beberapa Gelombang dalam Satu Branch (Dipilih)

Pekerjaan dibagi menjadi lima gelombang dalam branch yang sama:

1. perilaku katalog dan data yang mengubah perilaku,
2. responsif, aksesibilitas, dan mini-game,
3. penulisan antarmuka Indonesia dan Inggris,
4. data, editorial, sumber, dan lisensi,
5. polesan visual serta regresi penuh.

Setiap gelombang memiliki tes unit atau snapshot yang relevan. Setelah satu
gelombang stabil, pemeriksaan terkait dijalankan sebelum gelombang berikutnya.
Pendekatan ini dipilih karena temuan saling terkait, tetapi tidak semua
memerlukan data atau browser pada tahap yang sama.

### C. Dahulukan P1 dan P2

Rilis awal menjadi lebih kecil, tetapi pekerjaan editorial dan sebagian
penyempurnaan visual harus menunggu. Rilis ini menyatukan kelima gelombang.

## Perilaku dan Tampilan

### 1. Katalog, filter, dan koleksi

- `filter-core.ts` menjadi satu-satunya sumber aturan pencocokan. Nilai
  platform memiliki nama baku dan alias pencarian yang dapat dipakai oleh
  katalog, direktori platform, pencarian cepat, dan URL.
- Alias seperti `Windows` / `Microsoft Windows` dan `PS4` /
  `PlayStation 4` diarahkan ke platform baku yang sama. Label yang tampil
  tetap memakai nama baku dataset.
- State pencarian, filter, sort, rentang tahun, dan halaman dibentuk dari
  state URL saat ini. Membuka panel, menerapkan filter, berpindah detail, dan
  kembali ke katalog tidak menghapus kueri yang masih relevan.
- Tukar batas tahun yang terbalik. Bedakan tindakan menukar batas, membatasi
  tahun, dan membuang nilai asing. Tampilkan rentang akhir.
- Koleksi menghitung `current` berdasarkan halaman aktif. Kalimat penutup
  hanya muncul pada halaman terakhir dan menyebut rentang yang benar-benar
  tampil. Halaman sebelumnya dan berikutnya mempertahankan konteks koleksi.
- Paginasi memiliki `aria-current`, nama link yang unik, fokus ke heading atau
  awal hasil setelah navigasi, dan tautan sebelumnya/berikutnya yang
  dinonaktifkan secara semantik saat tidak tersedia.
- Bentuk tunggal dan jamak disediakan dalam i18n untuk `game`, `games`,
  `record`, dan seluruh counter lain. Bahasa Inggris tidak lagi menghasilkan
  “1 games” atau “1 records”.
- State kosong menyediakan tindakan pemulihan yang mempertahankan input sampai
  pengguna memilih untuk membersihkannya. Fokus dikembalikan ke kontrol yang
  logis setelah filter dihapus.

### 2. Kartu, detail, sumber, dan aset

- Kartu Baca memakai tinggi berbasis isi. Tahun, judul, deskripsi, dan meta
  mengalir sebagai kelompok yang terpisah pada ruang sempit.
- Teks kartu tidak diletakkan langsung di atas bagian gambar yang tidak stabil.
  Jika gambar dipakai sebagai latar, lapisan latar yang stabil dan token tema
  menjaga rasio minimal 4,5:1 untuk teks biasa dan 3:1 untuk teks besar.
- Gambar yang gagal dimuat memakai sampul pengganti lokal yang sudah tersedia,
  mempertahankan rasio, ukuran kartu, alt yang bermakna, dan tautan detail.
- Detail game memisahkan pengantar, fakta, kutipan, asal data, dan peringatan
  verifikasi. Peran pengembang dan penerbit hanya ditulis jika sumber
  mendukung perannya.
- Edisi atau versi game yang sama dibedakan berdasarkan platform dan atribut
  lain yang terverifikasi. Jika dua record tetap identik setelah pencocokan,
  UI tidak mengarang pembeda.
- Peringatan sumber dan lisensi menggunakan satu pola yang jelas. Peringatan
  menjelaskan apa yang belum diverifikasi dan tidak menyiratkan bahwa seluruh
  record pasti salah.

### 3. Responsif dan aksesibilitas

- Pada 320 px dan teks 200%, pakai simbol maskot dengan nama aksesibel GameIn
  bila tulisan logo tidak muat. Izinkan baris kedua jika diperlukan.
- Rak era dan daftar panjang memberi petunjuk bahwa ada isi lanjutan. Isi
  tetap dapat dicapai dengan keyboard dan sentuhan tanpa bergantung pada hover.
- Semua kontrol memiliki nama aksesibel yang spesifik, termasuk rentang
  `Tahun Awal`/`Tahun Akhir`, sakelar tema, buka/tutup grup, serta tombol keadaan.
- Indikator grup filter selalu mencerminkan `aria-expanded`, ikon, dan keadaan
  visual. Status tidak bergantung pada rotasi ikon saja.
- Dialog filter memiliki focus trap yang benar, mengembalikan fokus ke tombol
  pembuka, melewati elemen yang benar-benar tersembunyi, dan tidak membuat
  fokus jatuh ke `body`.
- Semua target sentuh utama berukuran minimal 44 × 44 CSS px dan diverifikasi
  terhadap navigasi bawah tetap. Elemen tidak boleh berada di bawah lapisan
  navigasi saat tindakan diharapkan.
- Pesan indeks, filter, URL, thumbnail, dan fullscreen membedakan keadaan
  memuat, gagal, belum pasti, serta pulih. Pesan selalu menyebut tindakan
  pemulihan yang benar-benar tersedia.
- Warna, ikon, teks, atribut ARIA, dan bentuk kontrol bekerja bersama sebagai
  penanda status. Gerak boleh memperjelas perubahan, tetapi tidak menjadi
  satu-satunya bukti.
- `prefers-reduced-motion` mematikan atau meringankan transisi yang tidak
  diperlukan, sementara status akhir, fokus, dan tindakan tetap sama.

### 4. Mini-game

- Fase `ready`, `playing`, `paused`, `over`, dan `error` menjadi sumber
  kebenaran untuk HUD, overlay, tombol, status teks, dan keyboard.
- Tombol Jeda nonaktif saat `ready`, `over`, dan `error`. Gunakan tombol aksi
  bernama Jeda atau Lanjut sesuai tindakan berikutnya. Ikon dan teks berubah
  bersamaan. Umumkan fase lewat status terpisah agar tombol tidak menyampaikan
  dua arti sekaligus.
- Jeda otomatis karena dialog, tab tersembunyi, atau navigasi tidak mengubah
  skor atau progres. Pengguna mendapat status yang bisa dipahami ketika
  kembali.
- Untuk Memory, minta konfirmasi ulang tahap setelah kartu pertama dibuka,
  pasangan ditemukan, atau waktu tahap berjalan. Batalkan tanpa kehilangan
  skor, waktu, atau kartu dan tetap dalam jeda. Jika disetujui, pertahankan
  hasil tahap sebelumnya. Reset seluruh sesi memakai konfirmasi terpisah.
- Fullscreen menampilkan label masuk/keluar yang benar, menangani penolakan
  API dengan pesan pemulihan, dan menyegarkan ukuran papan setelah
  `fullscreenchange`.
- HUD, overlay, status live, posisi Memory, serta kontrol sentuh tetap dapat
  dipakai dengan keyboard, sentuhan, dan mode gerak minimal.
- Papan yang gagal dibuat atau penyimpanan yang ditolak memberi pesan yang
  tidak mengarang rekor dan tidak membuat pengguna mengira sesi sudah aman.

### 5. Naskah dan artikel

- Gunakan kapitalisasi judul sesuai bahasa untuk semua judul halaman, menu,
  tombol, tab, dan label kolom. Pesan dan deskripsi memakai kapitalisasi kalimat.
- “From Read”, “All”, dan fragmen Inggris lain diperbaiki memakai istilah
  navigasi yang konsisten dengan `en.ts`.
- Ringkasan fallback selalu diberi label bahasa sebelum teks, termasuk pada
  deskripsi singkat kartu. Bahasa halaman tidak boleh disimpulkan dari URL
  ketika isi yang tampil berasal dari bahasa lain.
- Pertahankan kutipan apa adanya, termasuk atribusi dan penanda pemendekan
  lama. Letakkan kutipan panjang dalam bagian yang bisa dibuka setelah
  pengantar singkat. Pisahkan konteks waktu rilis dari peristiwa dalam cerita.
- Halaman detail menampilkan batas antara tulisan editorial GameIn, fakta
  bersumber, kutipan, dan asal data.
- Artikel draf mempertahankan status `draf`, `noindex, follow`, dan tidak masuk
  sitemap. Halaman daftar menjelaskan bahwa konten tersebut masih draf bila
  relevan, tanpa menyamarkannya sebagai artikel terbit.
- Target pratinjau adalah enam naskah Indonesia yang disunting dan enam
  pasangan Inggris berdasarkan fakta yang sudah diperiksa. Pertahankan status
  draf hingga tinjauan manusia. Jangan menulis klaim yang tak bisa diperiksa.
  Draf yang bisa diakses melalui URL tetap publik bila ikut diunggah. Sertakan
  daftar dan status naskah dalam keputusan rilis.
- Bilah progres membaca dihitung dari posisi isi yang sebenarnya dan mencapai
  100% ketika pembaca mencapai akhir isi, termasuk pada jalur dengan gambar,
  sumber, dan layar sempit.

### 6. Data, editorial, sumber, dan lisensi

- Catat kekosongan metadata dalam laporan. Hilangkan baris opsional yang
  kosong. Gunakan “Tidak tercatat” hanya bila keterangan ketiadaan memang
  diperlukan untuk memahami filter atau bidang tetap. Jangan menganggap
  semua game tanpa data seri pasti berdiri sendiri.
- Record dengan beberapa pengembang memisahkan peran hanya jika sumber
  mengonfirmasi perannya. Daftar platform panjang, termasuk record dengan 33
  platform dan 70 record dengan lebih dari 10 platform, memiliki tampilan
  yang dapat dibaca tanpa menghilangkan nilai.
- Sebanyak 760 ID Steam tidak memiliki tanggal pencatatan tautan. Hanya dua
  di antaranya tanpa `firstRelease`. Bedakan tanggal akses sumber, tanggal
  pencatatan ID, dan tanggal rilis. Jangan mengganti satu dengan lainnya.
- Coverage ringkasan Indonesia dan Inggris dihitung dari data terbaru, bukan
  snapshot `readiness.json` lama. Ringkasan yang belum ada tetap dilaporkan
  sebagai belum tersedia.
- Label retrieval mode mengikuti bukti proses. `live` hanya dipakai untuk data
  yang benar-benar diambil live, sedangkan cache diberi label snapshot.
- Peringatan verifikasi gambar pada 1.491 detail Indonesia dan lima sampul
  prosedural diselaraskan dengan manifest aset. Setiap pengecualian mencatat
  asal, jenis penggunaan, dan status hak pakai yang dapat diperiksa.
- Halaman Tentang dan Lisensi memakai klaim asal data yang sama. Sumber,
  tanggal pemeriksaan, lisensi kode, lisensi data, lisensi cover, dan status
  terjemahan dibedakan dengan jelas.
- Pemeriksaan eksternal tidak dianggap selesai hanya karena URL ada. Pipeline
  mencatat URL, judul sumber bila tersedia, waktu pemeriksaan, mode retrieval,
  jenis klaim yang didukung, dan status yang belum dapat dipastikan.

## Daftar Asli dan Patokan Penerimaan

Kolom G menunjukkan gelombang utama. Uji ulang seluruh baris pada gelombang 5
dan simpan hasil per nomor, termasuk subbagian 74. Nama berkas bukti di bawah
merujuk folder audit lokal 30 Desember. Uji menggunakan data sebelum dan sesudah
perubahan. Jika angka berubah, jelaskan selisihnya dengan daftar koreksi data.

### Identitas Visual dan Beranda

Pembanding: `home.png`, `tablet.png`, `picks.png`, `en-empty.png`, dan `id-home-320-dark.png`.

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 1 | 5 | Bawa ciri Jelajah Era ke katalog dan koleksi melalui tahun dan penanda dekade. Pada Tentang dan Lisensi gunakan contoh perjalanan satu game dari catatan sejarah ke sumbernya. Pertahankan fokus utama tiap halaman. |
| 2 | 5 | Pakai maskot yang tersedia untuk menemani petunjuk pemulihan di 404, hasil kosong, atau kegagalan muat. Batasi satu kemunculan pendamping per kondisi. Tindakan tetap terlihat tanpa gambar. |
| 3 | 5 | Bedakan struktur katalog, uraian Tentang, dan daftar hak penggunaan di Lisensi. Gunakan kelompok dengan judul langsung dan daftar fakta. Bandingkan urutan baca desktop dan HP. |
| 4 | 5 | Susun tingkat judul, pengantar, isi, dan keterangan secara konsisten. Periksa judul satu dan banyak baris di samping isi sebenarnya. |
| 5 | 5 | Dahulukan aksi utama dengan lime solid. Pilihan aktif mendapat garis atau centang. Angka biasa memakai warna teks. Tahun unggulan tetap menjadi fokus Jelajah Era. |
| 6 | 5 | Di tema terang, perjelas batas kontrol dan perbedaan permukaan pada kartu, dialog, dan latar. Periksa kondisi diam, aktif, fokus, dan nonaktif dengan warna hasil render. |
| 7 | 1 | Ketik `Tennis for Two` di beranda lalu pilih Filter. Katalog memuat satu hasil dengan input utuh dan membuka panel sekali. Muat ulang atau Kembali tidak membuka panel berulang. |
| 8 | 1 | Header membuka pencarian cepat. Formulir beranda mencari di katalog. Petunjuk Ctrl+K hanya muncul di pemicu yang benar. Enter pada input dan pada hasil terpilih tetap berbeda. |
| 9 | 2 | Beri tombol arah di tepi rak saat masih ada dekade tersembunyi. Uji delapan dekade dengan sentuhan dan keyboard, penanda aktif, dan kedua ujung rak. |
| 10 | 2 | Pada tablet 768 px pakai menu lipat dan navigasi bawah yang sudah ada. Mulai sidebar 224 px di 1.024 px. Uji 767/768/769 dan 1.023/1.024/1.025 px, tanpa kontrol ganda atau petunjuk pencarian terpotong. |
| 11 | 5 | Tetapkan titik fokus untuk delapan gambar utama. Pertahankan alat dan layar Tennis for Two dalam bingkai, tanpa distorsi atau ruang kosong berlebihan. Periksa saat berpindah maju dan mundur. |
| 12 | 5 | Di “Empat Era, Empat Alasan”, beri satu alasan spesifik untuk Spacewar!, Minesweeper, Crusader Kings III, dan Tennis for Two. Pastikan setiap alasan cocok dengan mekanik yang didukung sumber. |
| 13 | 2 | Tampilkan empat pilihan utuh dalam empat kolom di desktop yang cukup lebar, dua kolom saat ruang terbatas, dan rak geser dengan petunjuk di HP. Uji kartu terakhir dan akses Tab. |
| 14 | 3 | Jika tidak ada artikel dalam bahasa aktif, sembunyikan seluruh bagian beranda termasuk judul dan tautannya. Jika terisi, gunakan judul dan tautan yang spesifik seperti “Latest Articles” dan “View All Articles” dengan urutan tanggal yang sesuai. |
| 15 | 5 | Saat dekade berubah, prioritaskan tulisan dan tautan Main yang berhubungan melalui game atau tahun yang terbukti. Jika tidak ada pasangan, tampilkan pilihan umum berlabel jelas. Uji pergantian cepat, URL era, dan Kembali tanpa mengubah posisi baca. |

### Navigasi dan Tata Letak

Pembanding: `menuFocus.png`, `zoom-cat.png`, `id-long-320-dark.png`, dan `akses.json`.

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 16 | 2 | Pada 320 px dan teks 200%, logo, Cari, tema, dan Menu terlihat serta dapat difokuskan sepenuhnya di semua templat. |
| 17 | 2 | Sisakan ruang gulir setinggi navigasi bawah dan area aman perangkat. Saat fokus berpindah, titik tengah kontrol menerima tindakan, termasuk Hapus Filter dan Mulai. |
| 18 | 2 | Ukur lebar dan tinggi sasaran interaktif minimal 44 px, termasuk Reset dan tautan Jelajah. Pastikan area ketuk tidak bertumpuk. |
| 19 | 2 | Sediakan lebar penuh bagi judul panjang seperti Electronic Delay Storage Automatic Calculator. Hindari mengulang nama pada deskripsi dan pilihan aktif. |
| 20 | 2 | Pindahkan penghitung ke baris lain sebelum judul terpecah. Pada 200%, “Katalog” terbaca sebagai satu kata. Izinkan pemenggalan darurat hanya untuk token yang melebihi lebar tersedia. |
| 21 | 2 | Perjelas ukuran dan kontras jalur navigasi yang berguna, pertahankan tautan induk, dan hilangkan pengulangan judul panjang. Jangan menambah jalur dekoratif. |
| 22 | 5 | Header mengutamakan pencarian, tema, dan bahasa. Sidebar memuat tujuan utama. Footer memuat sumber dan bantuan navigasi. Uji keterjangkauan semua tujuan lama serta penanda halaman aktif. |

### Pencarian, Katalog, dan Filter

Pembanding: `windows.png`, `sonic.png`, `search-mobile.png`, `bad-filter.png`, `year.png`, `noimage.png`, `batas.json`, `interaksi.json`, dan `tambahan.json`.

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 23 | 1 | Katalog, Ctrl+K, panel, dan parameter platform mengenali Windows/Microsoft Windows serta PS4/PlayStation 4. Bandingkan himpunan slug dan total awal 1.034 serta 376. |
| 24 | 1 | Direktori mencari nama lengkap, label pendek, dan alias. Satu platform muncul sekali dan URL lama `microsoft-windows` tetap berlaku. |
| 25 | 1 | Satukan pembeda edisi di kartu, hasil cepat, dan detail. Dua pasang Sonic tahun 1991 dan 1992 harus bisa dibedakan sebelum membuka tautan dengan mouse maupun keyboard. |
| 26 | 1 | Setelah dua karakter, tampilkan saran awalan kategori berlabel genre, tema, atau platform. `Puzz` menyarankan Puzzle. Memilih saran menerapkan kategori spesifik. Mengetik tanpa memilih mempertahankan pencarian judul biasa. |
| 27 | 1 | Jelaskan tahun persis dan dekade, sertakan pilihan beralih. Pertahankan `1950` sebagai saran dekade dengan dua hasil dan opsi tahun persis nol. `1990` memberi tujuh hasil tahun itu, `1990-an` dan `1990s` memberi 227. |
| 28 | 2 | Dahulukan petunjuk ketuk di layar sentuh. Tampilkan bantuan panah, Enter, dan Esc saat memakai keyboard. Uji berganti input tanpa membuka ulang. |
| 29 | 2 | Umumkan satu status hasil setelah jeda ketik singkat, termasuk nol dan jumlah ditampilkan dibanding total. Jangan membacakan ulang semua tautan atau menggeser fokus input. |
| 30 | 1 | Simulasikan 503, respons lambat, dan indeks rusak. Coba Lagi mempertahankan kueri terbaru, memulihkan hasil tanpa memuat ulang halaman, serta mencegah respons lama menimpa hasil. |
| 31 | 3 | Bedakan kapasitas katalog dari hasil filter. Tampilkan total hasil sekali di dekat daftar dan rentang di paginasi. Hilangkan pengulangan total di deskripsi dan penghitung yang berdampingan. |
| 32 | 2 | Kelompokkan pencarian, filter aktif, dan urutan dekat dengan hasil. Bandingkan jarak ke hasil pertama sebelum dan sesudah pada 320 dan 390 px. |
| 33 | 2 | Susun tombol filter dalam baris atau kisi sesuai ruang, dengan tombol utama utuh. Periksa label terpanjang kedua bahasa dan penghitung aktif. |
| 34 | 2 | Sinkronkan arah panah dan `aria-expanded` kelima grup. Periksa transformasi ikon yang dihitung browser, termasuk saat gerak minimal dan ketika dibalik di tengah transisi. Grup tertutup dilewati Tab. |
| 35 | 1 | Terapkan pilihan langsung dan jelaskan efeknya. Esc menutup panel, mempertahankan Puzzle di URL dan hasil, serta mengembalikan fokus. Lihat Hasil memfokuskan awal daftar. |
| 36 | 1 | Hapus Filter mempertahankan kueri. Bersihkan Pencarian mempertahankan filter. Tampilkan Semua Game mengosongkan keduanya dan memulihkan urutan awal. Setiap perubahan kriteria kembali ke halaman pertama. |
| 37 | 2 | Saat menghapus pilihan, fokus menuju pilihan berikut, sebelumnya, lalu tombol Filter bila habis. Saat pulih dari nol hasil, fokus menuju status daftar. Uji Enter, Tab, dan Shift+Tab. |
| 38 | 2 | Sediakan input angka Tahun Awal dan Tahun Akhir dengan sasaran 44 px, sinkron dengan penggeser, batas tahun, dan URL. Uji batas sama, silang, input kosong, dan tahun persis. |
| 39 | 1 | `?g=SALAH&dari=1995&sampai=1990` memberi dua keterangan: genre tidak dikenali dan rentang menjadi 1990–1995. Uji parameter berulang, urutan, dan `Java Platform, Micro Edition` tanpa memecah namanya. |
| 40 | 1 | Utamakan genre yang cocok di kartu hasil, termasuk 17 dari 80 hasil Puzzle yang menempatkannya sebagai genre tambahan pada data awal. Pertahankan urutan sumber di detail. |
| 41 | 1 | Gagalkan gambar sebelum dan sesudah skrip siap, termasuk kartu yang dibuat ulang setelah filter. Tampilkan sampul prosedural sekali, tanpa ikon rusak, pergeseran, atau tautan hilang. |
| 42 | 2 | Tempatkan pesan kosong dan tindakan pemulihan tepat setelah kontrol. Singkirkan paginasi dan keterangan kosong yang berulang. `Galaga` + Puzzle kembali ke satu hasil setelah Hapus Filter. |

### Koleksi dan Detail

Pembanding: `akhir.png`, `en-single-1280-dark.png`, `sim.png`, `sonic-detail.png`, `hotline.png`, `scan.json`, dan `data/enriched/games.json`.

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 43 | 1 | Pindai seluruh HTML koleksi. Tak satu pun halaman dengan tautan berikutnya boleh menyatakan koleksi selesai. Halaman 2 dekade 1990-an menunjukkan 21–40 dari 227. Halaman 12 menunjukkan 221–227. |
| 44 | 1 | Arahkan ke halaman 3 dari halaman 2. Hanya pada halaman terakhir munculkan ajakan ke dekade berikut atau katalog. Uji juga koleksi satu halaman. |
| 45 | 1 | Jelaskan urutan direktori genre dan platform berdasarkan jumlah game menurun. Dekade tetap kronologis. Pisahkan dari urutan game dalam koleksi. |
| 46 | 1 | Hitung tahun terawal dan terakhir dari isi tiap dekade. Untuk 2020-an tampilkan cakupan 2020 sampai 2026 sesuai data saat audit. Jangan meramalkan isi 2029. |
| 47 | 1 | Di direktori utamakan jumlah kategori, awalnya 8 dekade, 19 genre, dan 224 platform. Perbarui hasil direktori saat mencari. Pada koleksi terpilih, hitung game. |
| 48 | 5 | Satu hasil memakai susunan gambar dan konteks berdampingan di desktop, bertumpuk di HP. Tampilkan tahun, genre, dan tautan detail. Pertahankan aturan indeksasi koleksi kecil. |
| 49 | 4 | Audit semua 1.496 entri. Cari ringkasan asli Indonesia yang cocok, prioritaskan yang kosong dan game unggulan. Laporkan cakupan awal 619 ID dan 1.490 EN, tambahan, penolakan, dan sisa per bahasa. Pisahkan pengantar GameIn dari hitungan kutipan. |
| 50 | 4 | Telusuri Snake (1976) dan Harry Potter and the Philosopher’s Stone (PlayStation, 2001) terlebih dahulu. Cek edisi sebelum menambah sumber. Bila belum cocok, jelaskan kekosongan dan bahasa deskripsi pendek. |
| 51 | 3 | Label bahasa mendahului teks alternatif, dengan `lang` pada isinya. Uji ID ke EN, EN ke ID, bahasa sendiri, dan tanpa kutipan. Periksa pula deskripsi metadata. |
| 52 | 4 | Utamakan pengantar ringkas dan akses penuh ke kutipan panjang, sumber, lisensi, dan status potongan. Periksa seluruh teks lebih dari 1.000 karakter sampai batas akhir tanpa mengubah bunyi kutipan. |
| 53 | 4 | Tinjau klaim waktu pada Doom, Watch Dogs: Legion, FIFA 22, Gran Turismo 7, dan seluruh hasil penandaan. Beri konteks waktu berdasarkan sumber di luar kutipan. |
| 54 | 4 | Batasi penanda otomatis untuk peninjauan editorial. Tampilkan peringatan hanya untuk konteks rilis yang terkonfirmasi. Ramalan dalam cerita Hotline Miami tidak memicu peringatan. |
| 55 | 4 | Hentikan pemilihan pengembang utama berdasarkan posisi pertama. Tinjau 221 entri multi-pengembang, khususnya Sonic dan Forza Horizon 6. Pertahankan daftar dengan peran bersumber dan catat konflik. |
| 56 | 4 | Telusuri kekosongan pengembang (35), penerbit (55), platform (1), tema (1.042), dan seri (298). Bedakan belum tercatat, belum diketahui, dan tidak berlaku berdasarkan bukti. Uji Tamagotchi. |
| 57 | 4 | Tampilkan cakupan tema aktual di panel, awalnya 454 dari 1.496. Sediakan pilihan tanpa data tema. Jangan menambahkan kategori hanya karena genre mirip. |
| 58 | 2 | Untuk lebih dari sepuluh platform gunakan satu baris selebar konten dengan daftar yang dapat dibuka. Pastikan semua 33 platform SimCity terbaca di HP dan bisa dijangkau lewat keyboard. |
| 59 | 4 | Tinjau ejaan resmi, merek, singkatan, dan angka Romawi melalui koreksi bersumber, termasuk SimCity. Pertahankan slug dan ID, cocokkan nama di dua indeks dan halaman. |
| 60 | 4 | Pindai judul tab per bahasa. Tambahkan tahun untuk nama berulang dan edisi bila tahun sama. Uji Sonic, Doom, Resident Evil, dan Tomb Raider tanpa mengubah judul resmi. |
| 61 | 1 | Sediakan Kembali ke Hasil Pencarian dengan kueri, filter, urutan, dan halaman asal. Pertahankan Katalog sebagai tujuan umum. Uji Galaga, halaman kedua, Back, bahasa lain, tautan langsung, dan konteks kedaluwarsa. |
| 62 | 5 | Urutkan identitas, pengantar, fakta, informasi lanjutan, artikel, rekomendasi, lalu sumber. Pertahankan atribusi dekat kutipan dan akses langsung ke sumber. Hilangkan bagian kosong. |

### Baca dan Main

Pembanding: `baca320.png`, `x2-baca.png`, `contrast.png`, `latar-kontras.png`, `cek.json`, `jeda.png`, dan `play.json`.

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 63 | 2 | Tahun, judul, deskripsi, dan metadata kartu Baca mengalir berurutan. Periksa Colossal Cave Adventure dan semua judul pada 320 px dan teks 200% tanpa tumpang tindih. |
| 64 | 2 | Tempatkan teks di permukaan stabil dengan gambar tetap terlihat. Ukur kontras di posisi huruf untuk setiap gambar dan kedua tema, juga pada sampul artikel. |
| 65 | 4 | Tinjau enam draf ID dan pasangannya dalam EN. Buat daftar prioritas editorial menuju target PRD 12 artikel dan 30 ulasan. Pisahkan jumlah topik, versi bahasa, draf, dan tulisan terbit. Jangan membuat ulasan berdasarkan pengalaman bermain rekaan. |
| 66 | 3 | Uji daftar EN dengan nol tulisan, hanya draf, hanya tulisan terbit, dan campuran. Pesan tentang draf hanya muncul jika ada draf. |
| 67 | 4 | Alih bahasa membuka pasangan artikel yang sama. Bila belum tersedia, jelaskan bahasa yang tersedia dan beri pilihan tetap membaca atau membuka daftar tujuan. Jangan berpindah otomatis ke daftar kosong. |
| 68 | 2 | Hitung progres dari awal hingga akhir isi artikel pada area baca yang terlihat. Capai 100% saat kalimat terakhir terlihat di atas navigasi, termasuk artikel pendek. Uji balik gulir, perubahan ukuran, dan gambar terlambat. |
| 69 | 4 | Periksa klaim, penyuntingan, dan rujukan per judul sesuai daftar di bawah. Setiap versi memiliki tautan yang mendukung isinya dan hubungan benar ke detail game. |
| 70 | 2 | Jeda nonaktif sejak HTML awal sampai permainan berjalan. Uji ketiga game sebelum mulai dan setelah selesai atau gagal. |
| 71 | 2 | Jeda berubah menjadi Lanjut saat berhenti manual maupun otomatis. Periksa ikon, nama aksesibel, fokus, skor, dan waktu ketika kembali bermain. |
| 72 | 2 | Di HP dahulukan usap atau tombol arah untuk Snake, geser pemukul dan cara meluncurkan bola untuk Breakout, serta ketuk dua kartu untuk Memory Match. Selaraskan dengan kontrol nyata dan bantuan keyboard. |
| 73 | 2 | Urutan Tab mengikuti posisi HUD. Uji perlindungan ulang tahap dan reset, posisi serta simbol Memory tanpa membocorkan kartu, arah dan kejadian Snake, serta peluncuran, nyawa, dan hasil Breakout. Sediakan status nonvisual tanpa membacakan setiap frame. |

**Pemeriksaan khusus nomor 69.** Perjelas peran petualangan teks pada
Colossal Cave Adventure. Kenalkan istilah *fixed shooter* dan *dual fighter*
lewat cara bermain Galaga. Tandai interpretasi tentang daya tarik Minesweeper.
Periksa pengaruh dan status pengembangan NetHack pada tanggal sumber. Verifikasi
klaim “pertama” pada Spacewar! atau hapus klaim itu. Hubungkan penutup Tennis
for Two dengan konteks demonstrasi di Brookhaven dan sumbernya.

### Penulisan, Sumber, dan Lisensi

| No. | G | Perubahan yang Diuji |
|---:|---:|---|
| 74 | 3 | Audit seluruh naskah ID/EN di kamus, templat, teks dinamis, judul tab, metadata, label aksesibel, dan artikel. Uji bagian A–I di bawah dengan hasil render kedua bahasa. |
| 75 | 4 | Cocokkan sumber, hak penggunaan, dan tanggal pada detail, artikel, Tentang, serta Lisensi. Verifikasi catatan untuk setiap aset aktif dan setiap klaim baru. Jelaskan secara spesifik bagian yang masih belum diketahui. |

| Bagian | Patokan Nomor 74 |
|---|---|
| A | Kapitalisasi judul, termasuk “Katalog Game”, “Semua Game”, “Lihat Detail”, dan “Sumber dan Metodologi”. “Jelajah / Katalog” sudah tepat secara kapitalisasi. Periksa kegunaan jalurnya secara terpisah. Gunakan “Game Catalog” dan “View Details”. Jaga nama resmi serta kata tugas. |
| B | Ganti jargon internal dengan istilah pengunjung, misalnya “Informasi game ini berasal dari sumber yang tercantum di bawah.” Simpan istilah teknis jika memang diperlukan pada metodologi. |
| C | Uji 0/1/2 pada daftar statis dan dinamis, hasil, filter, paginasi, waktu baca, dan koleksi. Pastikan “1 game found”, “The 1960s”, dan “Explore the 1970s” sesuai konteks. |
| D | Format jumlah lokal: 1.496 game dan 1,496 games. Jangan beri pemisah ribuan pada tahun, kode, atau ID. |
| E | Rata kanan-kiri pada paragraf uraian, baris terakhir alami. Periksa celah kata pada kolom sempit. Atur lebar dan aliran teks terlebih dahulu. |
| F | Uji isi utama pada 16–18 px sesuai fungsi, ukuran relatif, dan panjang baris di bawah 80 karakter. Bedakan metadata dari bacaan panjang. |
| G | Gunakan padanan yang konsisten seperti Layar Penuh, Ulasan, Pengembang, dan Penerbit. Jelaskan istilah permainan khusus seperti Charge saat pertama dipakai. |
| H | Lokalkan nama jalur navigasi, penggeser, dan tombol ikon. Pastikan status tema aktif dapat dikenali dengan dan tanpa warna di desktop maupun HP. |
| I | Tinjau kalimat berulang, tanda baca, serta gaya bahasa editorial. Bandingkan kutipan dengan teks sumber agar perubahan naskah UI tidak mengubah kutipan. |

**Nomor 75.** Buat inventaris berdasarkan berkas yang benar-benar dipilih
`thumbnailFor`, termasuk 1.495 WebP di penyimpanan, gambar sampel, empat
pengecualian yang sengaja tidak dipakai, dan lima sampul prosedural yang tampil.
Bedakan berkas tersimpan dari pilihan aktif. Catat slug, jalur dan identitas
berkas, jenis gambar, URL asal, pembuat, tanggal akses, lisensi, bukti izin,
dan status tiap bidang. Biarkan nilai kosong bila bukti belum ada. Kesamaan
slug dengan salah satu dari 21 sampel tidak membuktikan asal WebP.
Pertahankan keputusan penggunaan gambar yang ada dan peringatannya.
Gunakan `alt=""` untuk dekorasi atau pengulangan judul di tautan yang sama,
serta deskripsi bermakna untuk gambar informatif. Tautan Steam hanya rujukan.
Jelaskan waktu pengambilan data tanpa memberi kesan pembaruan waktu nyata.
Pisahkan lisensi kode, metadata, kutipan, dan gambar.

## Alur yang Menghubungkan Beberapa Halaman

```text
Beranda: Tennis for Two → Filter
Katalog: Tennis for Two · 1 game → panel otomatis terbuka
Pilih filter → URL dan jumlah berubah → Lihat Hasil → fokus pada hasil
Detail → Kembali ke Hasil Pencarian → hasil yang sama

Koleksi 1990-an
21–40 dari 227 game    [Sebelumnya] 1 [2] 3 … 12 [Berikutnya]
221–227 dari 227 game  [Sebelumnya] … 11 [12]    [Jelajahi 2000-an]
```

- Gunakan parameter sekali pakai untuk membuka filter. Hapus hanya penanda
  tersebut setelah dialog siap. Pertahankan kueri, pilihan berulang, urutan,
  dan halaman yang sah. Bedakan paginasi statis dari `?page=` berfilter.
- Bangun tautan kembali dari konteks katalog yang terikat pada halaman detail
  tujuan. Hanya terima rute internal katalog dan parameter yang dikenal.
  Jangan meneruskan alamat eksternal. Tanpa konteks yang sah, tawarkan katalog
  umum. Jaga canonical tetap bersih dan jangan bergantung pada penyimpanan lokal.
- Gunakan pengenal pasangan artikel eksplisit, ID konten unik, dan slug publik
  yang stabil per bahasa. Periksa pasangan timbal balik, tautan detail, daftar,
  sitemap, canonical, dan alternatif bahasa. Jangan memilih entri pertama bila
  pasangan hilang. Pertahankan enam alamat lama.
- Kerjakan koreksi melalui `research/` dengan sumber per bidang, keluaran
  terpisah, dan perbandingan sebelum mengganti data aktif. Pertahankan data
  awal, 1.496 ID, slug, kutipan lama, dan riwayat snapshot. Gagalkan perubahan
  jika jumlah turun, pasangan salah, atau bukti koreksi hilang.
- Gunakan sumber publik yang diizinkan. Kelompokkan permintaan per sumber,
  gunakan kembali hasil valid, hormati batas layanan, dan hentikan pengambilan
  saat kuota tercapai. Kegagalan akses berarti belum terverifikasi. Jangan
  menandai fakta atau lisensi sebagai sah hanya karena halaman memberi HTTP 200.

## Rencana Verifikasi

### Tes Otomatis

- Tambahkan atau sesuaikan Vitest untuk alias platform, filter URL,
  pluralisasi, paginasi, koleksi, summary fallback, provenance, dan state
  mini-game.
- Tambahkan pemeriksaan markup untuk nama aksesibel, `aria-current`,
  `aria-expanded`, status kontrol, dan fallback gambar.
- Tambahkan tes regresi yang gagal bila label “1 games”, “1 records”, atau
  “From Read” kembali muncul.
- Jalankan `npm run check`, `npm test`, `python -m unittest discover -s research/tests -t .`,
  validator data dengan pemeriksaan sumber, `npm audit`, `npm outdated`, dan
  `npm run build`. Tinjau peringatan dependensi tanpa menaikkan versi mayor.
- Bandingkan daftar rute dengan 5.004 HTML awal, tautan internal, fragmen,
  aset, canonical, sitemap, status indeksasi, dan kedua indeks JSON. Jelaskan
  setiap URL baru atau hilang. Perbarui README, PRD, dan DESIGN sesuai hasil.

### Pengujian di Browser

Gunakan `ego-browser` pada hasil build setelah build selesai, dengan:

- ID dan EN.
- Tema gelap dan terang.
- 320, 375, 390, 768, 1.280, dan 2.560 px.
- Pembesaran teks 200% pada 320 dan 1.280 px.
- Keyboard: skip link, pencarian, filter, dialog, paginasi, detail, artikel,
  dan seluruh kontrol game.
- Pointer dan emulasi sentuhan, termasuk titik yang dekat dengan navigasi bawah.
- Alur kosong, gagal, pulih, kueri panjang, judul panjang, platform panjang,
  data kosong, dan thumbnail gagal.
- Snake, Memory, dan Breakout dari siap, mulai, bermain, jeda, lanjut, reset,
  fullscreen, gagal, dan selesai sesuai aturan masing-masing.
- Interupsi navigasi dan motion dengan `prefers-reduced-motion`.
- Ulangi matriks 798 kondisi awal dan tambahkan halaman baru. Ukur warna
  latar aktual, ukuran huruf sebelum dan sesudah, sasaran klik, dan fokus.
  Gunakan `break-ui` untuk kasus ekstrem di lingkungan lokal. Laporkan 13
  kriteria antarmuka dengan bukti per jenis halaman. Pisahkan simulasi dan
  uji perangkat nyata. Jangan bawa kontrol pengujian ke produksi.

### Data dan sumber

- Hitung ulang cakupan dari `data/enriched/games.json`. Bedakan laporan
  terbaru dari `readiness.json` tanggal 19 Oktober yang mencatat 618 ID.
- Validasi setiap data yang ditambahkan terhadap sumber yang disimpan.
- Simpan laporan pemeriksaan sebagai bahan QA lokal terpisah dari data
  produksi. Jangan memasukkan kredensial, cookie, atau path rahasia.
- Untuk lisensi gambar yang belum dapat dibuktikan, pertahankan peringatan
  dan catat statusnya sebagai **Belum terverifikasi**.

### Preview dan deployment

1. Buat build final dan jalankan preview lokal dari `dist/`.
2. Uji seluruh alur prioritas dan cocokkan dengan patokan penerimaan.
3. Periksa isi paket, status Git, izin rilis, dan pemicu publikasi.
4. Catat deployment aktif untuk pemulihan. Setelah pemeriksaan lulus,
   gabungkan satu commit ke `master` dengan fast-forward dan tandai versi stabil.
5. Kirim `master` dan tag. Cocokkan hash berkas sebelum mengunggah artefak
   pratinjau ke Cloudflare Pages. Bila isi berubah, ulangi pengujian.
6. Bandingkan sampel live dengan build, periksa status deployment, dan
   laporkan batas pemeriksaan. Jangan menyatakan seluruh produksi identik dari
   sampel saja.

7. Bila versi live bermasalah, hentikan rilis lanjutan dan minta keputusan
   untuk memulihkan deployment sebelumnya. Rollback belum diuji.

## Detail Teknis yang Fleksibel

Detail teknis berikut boleh diputuskan saat implementation plan selama tidak
mengubah pengalaman yang dijelaskan:

- Apakah alias platform disimpan sebagai tabel baru atau sebagai fungsi
  normalisasi di `filter-core.ts`.
- Cara berbagi tampilan sampul prosedural di halaman statis dan kartu dinamis.
- Apakah label fallback bahasa berupa badge, kalimat pembuka, atau pasangan
  `dt/dd`, selama label terbaca tanpa warna dan tidak mengubah makna.
- Struktur skrip pengujian browser dan lokasi artefak QA lokal.

Keputusan yang mengubah redaksi sumber, status artikel, penggunaan aset,
identitas visual, atau cakupan deployment memerlukan persetujuan pemilik proyek.
