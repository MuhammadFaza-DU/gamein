# PRD: gamein

> Status: Arah produk disetujui. Workflow implementasi dan build belum dimulai.
>
> Prinsip konsep: **katalog adalah poros; Main dan Baca memperkaya perjalanan menemukan game.**

## 1. Executive Summary

### Problem Statement

Orang yang ingin menemukan game sering harus berpindah antara katalog, artikel, dan halaman sumber yang terpisah. Hasilnya, pencarian game terasa seperti pekerjaan mengumpulkan informasi, bukan pengalaman menemukan sesuatu yang layak dimainkan atau dibaca.

Project saat ini memiliki dataset 1.496 game dan riset sumber awal, tetapi PRD sebelumnya mencampur katalog, tiga mini-game, dan editorial sebagai tiga produk yang sama besar. Scope tersebut belum memberi prioritas yang jelas dan belum memiliki kontrak data serta pipeline aset yang dapat diulang.

### Proposed Solution

`gamein` adalah katalog game web bilingual yang membantu pengunjung menemukan game melalui tiga jalur yang saling terhubung:

1. **Jelajah** adalah poros utama: pencarian, filter, kartu katalog, halaman detail, dan sumber data.
2. **Main** adalah lapisan rekreasi singkat: mini-game orisinal yang menjadi pintu masuk atau jeda, bukan pengganti katalog.
3. **Baca** adalah lapisan konteks: review dan artikel yang selalu terhubung ke entri katalog, bukan majalah terpisah.

Pengunjung dapat masuk dari salah satu jalur, tetapi struktur navigasi dan hubungan konten selalu membantu mereka kembali ke katalog.

### Success Criteria

Target berikut berlaku setelah fase yang bersangkutan selesai. Angka yang masih menunggu keputusan pemilik diberi label TBD.

| ID | Kriteria | Target terukur | Fase |
|---|---|---|---|
| SC-1 | Validitas katalog | 21/21 record vertical slice lolos kontrak schema pada Catalog MVP; 1.496/1.496 record lolos pada Catalog v1; slug dan ID unik di setiap fase | Catalog MVP dan Catalog v1 |
| SC-2 | Penemuan game | Filter dan pencarian lokal memiliki p95 waktu respons maksimal 100 ms pada benchmark 21 record di Catalog MVP dan dataset penuh di Catalog v1 | Catalog MVP dan Catalog v1 |
| SC-3 | Integritas rute | 100% route yang dihasilkan dari manifest slice memiliki halaman valid pada Catalog MVP; target yang sama berlaku untuk 1.496 record pada Catalog v1 | Catalog MVP dan Catalog v1 |
| SC-4 | Kualitas akses | Tidak ada pelanggaran kritis atau serious pada page types Catalog MVP; alur pencarian, filter, navigasi, dan detail dapat digunakan dengan keyboard | Catalog MVP |
| SC-5 | Kinerja | Halaman beranda, katalog, dan detail mencapai Core Web Vitals target pada perangkat uji yang ditentukan; arcade diukur saat Main v1 dirilis; ambang final TBD setelah baseline | Catalog MVP, Catalog v1, dan Main v1 |
| SC-6 | Sumber dan atribusi | Setiap record pada slice memiliki daftar sumber yang dapat ditelusuri; cakupan provenance diperluas ke seluruh dataset pada Catalog v1 | Catalog MVP dan Catalog v1 |
| SC-7 | Hubungan tiga pilar | Setiap halaman Baca dan Main yang dirilis memiliki tautan kontekstual yang benar ke katalog atau beranda; tidak ada pilar yang menjadi halaman yatim | Setelah pilar terkait dirilis |
| SC-8 | Bilingual | Semua string antarmuka pada route ID dan EN tersedia dan memiliki `lang`, canonical, serta `hreflang` yang benar | Catalog MVP |

### Product Promise

> Temukan game yang menarik, pahami konteksnya, lalu pilih apakah ingin menjelajah lebih jauh, membaca, atau bermain sebentar.

### Keputusan konsep yang sudah diterapkan di draft ini

- Catalog MVP memakai 21 record yang dipilih secara stratified. Catalog v1 baru membawa seluruh 1.496 record.
- Catalog MVP adalah validasi internal, bukan release publik. Release publik pertama baru dipertimbangkan setelah Catalog v1 memenuhi quality gate.
- Main tetap berisi Snake, Breakout, dan Memory Match, tetapi dikerjakan setelah katalog stabil dan dapat dirilis bertahap.
- Baca memakai satu katalog `/baca` dengan tipe konten `review` dan `artikel`.
- Locale ID dan EN berlaku untuk UI sejak Catalog MVP. Deskripsi katalog boleh memakai bahasa sumber atau fallback yang diberi label; terjemahan penuh bukan syarat MVP.
- Cover procedural menjadi default untuk release publik. Artwork Steam hanya dapat masuk setelah keputusan hak pakai dan manifest sumber selesai.
- Target deployment awal adalah static hosting Netlify atau Vercel. Provider final masih perlu dipilih.
- Provenance disimpan per record dalam daftar sumber, bukan hanya dicatat di dokumen metodologi.
- Wikipedia dipakai sebagai sumber riset untuk tulisan ulang, bukan sebagai teks yang disalin langsung ke halaman.
- Target 30 review dan 12 artikel dikerjakan bertahap setelah template editorial dan quality gate siap.
- Baseline performa ditetapkan setelah vertical slice diukur pada target deployment.
- Lisensi source code dan dataset turunan wajib diputuskan sebelum release publik, tetapi tidak menghalangi validasi internal.

## 2. User Experience & Functionality

### 2.1 User Personas

| Persona | Situasi | Kebutuhan |
|---|---|---|
| Penjelajah utama | Ingin mencari game berdasarkan era, genre, tema, atau platform | Katalog yang dapat dipindai, filter yang jelas, dan detail yang dapat dipercaya |
| Pemain singkat | Memiliki waktu beberapa menit dan ingin interaksi ringan | Akses cepat ke mini-game, kontrol yang jelas, dan sesi yang tidak membutuhkan akun |
| Pembaca konteks | Ingin memahami mengapa sebuah game penting atau menarik | Tulisan terkurasi yang terhubung langsung ke game dan sumbernya |
| Pemilik proyek | Ingin project yang rapi, dapat dirawat, dan dapat dibanggakan | Scope yang terkendali, data reproducible, desain konsisten, dan kualitas yang bisa diverifikasi |

### 2.2 Information Architecture

Katalog menjadi struktur utama. Main dan Baca tidak boleh membuat navigasi utama berubah menjadi daftar fitur yang tidak berhubungan.

```text
/                         Beranda: pintu masuk ke Jelajah, Main, dan Baca
/id/ dan /en/             Locale dengan prefix yang konsisten
/id/katalog               Katalog, pencarian, filter, dan pagination
/id/katalog/[slug]        Detail satu game
/id/arcade                Daftar mini-game yang sudah dirilis
/id/arcade/[slug]         Satu mini-game yang dapat dimainkan
/id/baca                  Daftar review dan artikel yang sudah tersedia
/id/baca/[slug]           Detail tulisan dan game terkait
/id/tentang               Sumber data, lisensi, metodologi, dan batasan
/id/404                   Halaman tidak ditemukan
```

Prefix `/en/` memakai struktur yang sama. Diagram di atas hanya menampilkan satu locale.

URL `/` mengarahkan pengunjung ke `/id/`; seluruh halaman produk memakai prefix locale.

Route `/kontak` belum menjadi bagian wajib karena belum ada keputusan tentang kanal kontak. Jangan menaruh link ke halaman yang belum memiliki tujuan nyata.

### 2.3 Core User Flow

#### Flow utama: menemukan game

1. Pengunjung membuka beranda atau langsung membuka katalog.
2. Pengunjung mencari judul atau memilih filter genre, tema, platform, dan rentang tahun.
3. Hasil diperbarui tanpa reload dan filter tercermin di URL.
4. Pengunjung membuka halaman detail.
5. Detail menampilkan metadata, deskripsi dengan provenance, cover atau placeholder jujur, dan tautan ke tulisan atau mini-game yang benar-benar tersedia.
6. Pengunjung dapat kembali ke hasil sebelumnya tanpa kehilangan filter.

#### Flow pendukung: membaca

1. Pengunjung menemukan review atau artikel dari beranda, halaman detail, atau halaman Baca.
2. Tulisan menampilkan game terkait dan sumber yang digunakan.
3. Pengunjung dapat kembali ke detail game atau hasil katalog.

#### Flow pendukung: bermain

1. Pengunjung memilih mini-game dari beranda atau Arcade.
2. Halaman menjelaskan kontrol sebelum sesi dimulai.
3. Pengunjung dapat mulai, pause, mengulang, dan kembali ke katalog tanpa kehilangan konteks navigasi.

### 2.4 User Stories and Acceptance Criteria

#### A. Katalog dan penemuan

**US-A1**: Sebagai penjelajah, saya ingin mencari game berdasarkan judul agar dapat langsung menemukan entri yang saya kenal.

- Input pencarian mencocokkan judul tanpa membedakan huruf besar dan kecil.
- Pencarian mengabaikan diakritik, sehingga `pokemon` dapat menemukan `Pokémon`.
- Hasil kosong menampilkan jumlah hasil dan tindakan untuk menghapus query atau filter.
- Pengukuran performa memakai benchmark yang ditentukan dan melaporkan p95, bukan satu pengukuran terbaik.

**US-A2**: Sebagai penjelajah, saya ingin menyaring katalog berdasarkan metadata yang tersedia.

- Filter minimum: genre, tema, platform, dan rentang tahun.
- Filter tema memiliki status eksplisit `tidak tercatat` karena banyak record belum memiliki tema.
- Kombinasi filter dapat dibagikan melalui URL.
- URL dapat dimuat ulang dan menghasilkan keadaan filter yang sama.
- Nilai filter yang tidak lagi tersedia ditangani sebagai keadaan invalid yang dapat dipulihkan, bukan error diam-diam.

**US-A3**: Sebagai penjelajah, saya ingin membuka detail yang konsisten untuk setiap game.

- Setiap record valid menghasilkan satu route detail.
- Detail menampilkan nama, tahun, genre, tema bila tersedia, platform bila tersedia, developer bila tersedia, publisher bila tersedia, series bila tersedia, deskripsi, provenance, dan status cover.
- Field kosong tidak ditampilkan sebagai fakta yang dibuat-buat.
- Link ke Baca atau Main hanya muncul bila konten tersebut benar-benar tersedia.
- Navigasi kembali mempertahankan query katalog bila pengguna datang dari hasil filter.

#### B. Beranda dan hubungan konten

**US-B1**: Sebagai pengunjung baru, saya ingin memahami apa yang dapat saya lakukan di gamein tanpa membaca penjelasan panjang.

- Beranda menjelaskan katalog sebagai fungsi utama.
- Beranda menyediakan jalur yang jelas ke katalog, Arcade, dan Baca.
- Contoh game, artikel, atau mini-game yang ditampilkan harus berasal dari data atau konten nyata.
- Tidak boleh ada statistik pengguna, testimoni, atau klaim popularitas yang tidak memiliki sumber.

**US-B2**: Sebagai pembaca atau pemain, saya ingin menemukan katalog dari konten pendukung.

- Setiap tulisan yang membahas game memiliki link ke detail game terkait.
- Setiap mini-game memiliki link kembali ke beranda atau katalog.
- Link tidak mengarah ke halaman placeholder yang belum berfungsi.

#### C. Main dan mini-game

**US-C1**: Sebagai pemain singkat, saya ingin memainkan mini-game tanpa akun atau backend.

- Mini-game yang dirilis berjalan tanpa API runtime.
- Kontrol, tujuan, dan cara pause terlihat sebelum permainan dimulai.
- Tombol mulai, pause, ulang, dan kembali merupakan kontrol DOM yang dapat difokus.
- Skor lokal bersifat opsional dan tidak menghalangi permainan bila `localStorage` tidak tersedia.
- Efek gerak dan suara mengikuti preferensi pengguna.

Jumlah mini-game target adalah tiga sesuai ide awal, tetapi setiap mini-game harus melewati quality gate sendiri sebelum ditambahkan ke release. Menambahkan tiga game sekaligus tidak boleh menurunkan kualitas katalog.

Baseline Main yang dibawa dari PRD lama:

| Game | Aturan inti | Papan | Kontrol utama | Skor awal |
|---|---|---|---|---|
| Snake | Ular memanjang, mengambil makanan, dan kalah saat menabrak dinding atau diri sendiri | Grid 24 x 24, mulai 3 segmen | Swipe, panah, atau WASD | 10 x makanan x level |
| Breakout | Bola memantul dan menghancurkan bata | Kanvas rasio 4:3, 10 kolom x 6 baris, 5 level | Geser paddle atau panah kiri-kanan | 1 x bata x level, bonus 100 saat level selesai tanpa kehilangan nyawa |
| Memory Match | Membuka dua kartu dan mencocokkan pasangan | Grid 4 x 4, 8 pasang | Tap, klik, Tab, dan Enter/Space | 10000 dikurangi langkah dan waktu, minimum 0 |

Detail angka seperti kenaikan kecepatan, jumlah nyawa, pause, reduced motion, dan storage key harus dibawa ke spesifikasi Main sebelum implementasi game dimulai. Main v1 boleh merilis satu game lebih dahulu.

#### D. Baca dan editorial

**US-D1**: Sebagai pembaca, saya ingin tulisan memberi konteks yang spesifik tentang game.

- Setiap tulisan memiliki game terkait, tanggal atau status editorial, dan sumber fakta bila diperlukan.
- Review berskor hanya dirilis bila skala, alasan skor, pro, dan kontra sudah ditentukan.
- Artikel tidak boleh dibuat untuk memenuhi kuota bila tidak memiliki sudut pandang dan sumber yang jelas.
- Jumlah 30 review dan 12 artikel adalah target kurasi, bukan filler requirement.

Kontrak konten awal:

- `review` memiliki tepat satu game utama.
- `artikel` dapat memiliki satu atau lebih game terkait.
- Keduanya hidup dalam satu route `/baca/[slug]` dan dibedakan oleh `contentType`.
- Halaman detail game hanya menampilkan tulisan yang memiliki relasi valid ke game tersebut.

#### E. Akses dan locale

**US-E1**: Sebagai pengguna keyboard, saya ingin menavigasi fungsi katalog tanpa mouse.

- Semua link, input, filter, pagination, dan dialog dapat dicapai dan dioperasikan dengan keyboard.
- Focus indicator terlihat.
- Ada skip link.
- Empty, loading, dan error state tersedia untuk bagian yang mengambil atau memproses data.

**US-E2**: Sebagai pengguna Indonesia atau Inggris, saya ingin menggunakan antarmuka dalam bahasa saya.

- Route ID dan EN menggunakan prefix yang konsisten.
- `html lang`, canonical, dan `hreflang` sesuai locale.
- Tanggal dan angka diformat sesuai locale.
- Katalog tidak menerjemahkan nama resmi game secara sembarangan.

### 2.5 Non-Goals

- Akun, autentikasi, profil, dan sinkronisasi skor.
- Backend, database runtime, API runtime, komentar, rating pengguna, atau leaderboard global.
- Sistem rekomendasi AI.
- Hosting atau embedding game pihak ketiga.
- Marketplace, monetisasi, iklan, dan tracking berbasis cookie.
- Mengisi kuota editorial dengan teks generik atau klaim yang tidak memiliki sumber.
- Menyelesaikan seluruh masalah atribusi Wikidata secara otomatis tanpa sumber pembanding.

## 3. AI System Requirements

### 3.1 Runtime

Tidak ada fitur AI saat runtime. Situs yang sudah dibangun tidak boleh membutuhkan LLM, API key, atau layanan inference.

### 3.2 Build-time assistance

AI dapat dipakai untuk membantu membuat draf atau mengelompokkan data, tetapi hasilnya bukan sumber kebenaran.

- Metadata faktual harus berasal dari sumber yang dapat ditelusuri.
- Teks yang dibuat atau diterjemahkan dengan bantuan AI harus ditinjau manusia sebelum dirilis.
- Setiap fakta editorial harus memiliki sumber atau ditandai sebagai opini.
- Dilarang menyalin `short_description` Steam ke situs.
- Jika memakai teks Wikipedia, provenance, atribusi, tautan sumber, dan kebijakan share-alike harus ditentukan sebelum publikasi.

### 3.3 Evaluation Strategy

Sebelum konten editorial dirilis:

- Buat daftar fakta yang harus benar untuk setiap tulisan.
- Periksa judul game, tahun, platform, developer, publisher, dan mekanik yang disebut.
- Tandai opini sebagai opini dan pisahkan dari fakta.
- Tolak tulisan yang hanya berisi pujian umum atau tidak memiliki detail yang dapat diverifikasi.

## 4. Technical Specifications

### 4.1 Proposed Architecture

Stack berikut adalah rekomendasi untuk didiskusikan, bukan keputusan final yang sudah disetujui.

| Lapisan | Rekomendasi | Alasan |
|---|---|---|
| Framework | Astro static output | Cocok untuk katalog dan konten yang dominan HTML dengan pulau interaktif terbatas |
| Styling | CSS token atau utility layer yang tetap memiliki token pusat | Menjaga konsistensi cover, kartu, detail, dan locale |
| Interaksi katalog | TypeScript dengan indeks JSON terukur | Tidak membutuhkan backend untuk dataset statis |
| Mini-game | TypeScript dan Canvas 2D dengan kontrol DOM | Menjaga payload kecil sambil mempertahankan akses keyboard |
| Konten editorial | File markdown atau content collections dengan schema | Review dan artikel dapat divalidasi saat build |
| Pengujian | Unit test, browser test, accessibility check, dan performance budget | Requirement katalog mencakup data, perilaku, dan kualitas halaman |

Pemilihan stack final dilakukan setelah vertical slice katalog terbukti dapat dibangun dan diukur.

### 4.2 Data Contract

Sumber saat ini adalah `data/games.json` dengan 1.496 record. Sebelum dipakai oleh aplikasi, schema harus dinormalisasi dan divalidasi.

Field inti:

```jsonc
{
  "id": "Q...",
  "name": "Nama game",
  "slug": "nama-game-1991-q...",
  "description": "Deskripsi dengan provenance",
  "year": 1991,
  "firstRelease": "1991-06-23",
  "genres": ["Platformer"],
  "themes": [],
  "developers": [],
  "publishers": [],
  "platforms": [],
  "series": [],
  "steamAppId": 12345,
  "sources": [
    {
      "kind": "wikidata",
      "id": "Q...",
      "url": "https://www.wikidata.org/wiki/Q...",
      "retrievedAt": "YYYY-MM-DD"
    }
  ]
}
```

Kontrak yang harus diputuskan dan kemudian dijaga oleh validator:

- Semua field array dinormalisasi menjadi array, termasuk saat sumbernya tidak memiliki key.
- `id` adalah identifier Wikidata dan harus unik.
- `slug` harus unik, stabil, lowercase, dan tidak berubah hanya karena urutan dataset berubah.
- `year` harus berupa tahun valid dalam rentang yang disepakati.
- `firstRelease` harus berupa tanggal ISO atau `null` dengan aturan yang konsisten.
- Nilai kosong tidak boleh diubah menjadi string seperti `Unknown` tanpa keputusan tampilan yang jelas.
- `sources` berisi satu atau lebih sumber yang menjelaskan asal data atau teks pada record. Struktur awalnya memuat jenis sumber, identifier atau URL, dan tanggal pengambilan.
- Provenance per field belum diwajibkan pada Catalog MVP. Jika satu sumber hanya mendukung sebagian record, pipeline harus mencatat batas cakupannya.
- Setiap perubahan dataset menghasilkan report jumlah record, field kosong, duplicate, dan perubahan slug.

### 4.3 Provenance and Licensing

Metadata dan aset harus dipisahkan secara konseptual:

- Wikidata menjadi sumber metadata awal dengan lisensi CC0.
- Wikipedia dapat menjadi sumber ringkasan atau fakta tambahan dengan atribusi CC BY-SA 4.0, bila kebijakan penggunaan dan share-alike sudah disetujui.
- Steam App ID adalah metadata referensi. Artwork dan teks Steam memiliki risiko hak cipta berbeda dari ID-nya.
- Cover Steam tidak boleh dianggap CC0 hanya karena record gamenya berasal dari Wikidata.
- Dataset final harus memiliki provenance per record melalui field `sources`. Manifest global boleh ditambahkan untuk metadata pengambilan, tetapi tidak menggantikan sumber pada record.

### 4.4 Asset Pipeline

Resource cover belum siap. Sebelum build katalog penuh, siapkan pipeline yang:

1. Membuat daftar aset yang dibutuhkan dari dataset final.
2. Mengambil hanya sumber yang diizinkan.
3. Menghasilkan ukuran, format, aspect ratio, dan checksum yang konsisten.
4. Mencatat source URL, tanggal pengambilan, status lisensi, dan fallback.
5. Menghasilkan cover prosedural yang secara sadar merupakan bagian dari bahasa visual, bukan placeholder yang disamarkan.
6. Menjadikan cover procedural sebagai default release publik.
7. Menyimpan artwork Steam hanya bila keputusan hak pakai, disclosure, dan manifest sumber sudah disetujui.

Angka cakupan artwork dan estimasi ukuran tidak boleh dimasukkan sebagai komitmen sebelum seluruh pipeline atau metode pengukurannya tersedia di repository.

### 4.5 Search and Filter

- Dataset katalog dimuat dengan strategi yang tidak mengirim 1.496 kartu penuh ke DOM pada saat pertama.
- Pencarian judul menggunakan normalisasi case dan diakritik.
- Filter menggunakan vocabulary yang berasal dari dataset final, bukan daftar yang diketik terpisah.
- Filter URL harus memiliki parser dan serializer yang diuji bolak-balik.
- Pagination atau load-more harus memiliki aturan canonical yang jelas dan tidak membuat halaman yang sama terindeks berkali-kali.
- Benchmark dilakukan pada dataset penuh, bukan hanya contoh kecil.

### 4.6 Localization

- Semua string UI berada di sumber terjemahan terstruktur.
- Route locale menggunakan prefix.
- Detail game tidak menerjemahkan nama resmi tanpa sumber atau keputusan editorial.
- Catalog MVP tidak mewajibkan deskripsi penuh dalam dua bahasa. Tampilkan bahasa sumber atau fallback dengan label yang jelas dan jangan menyamarkan teks sebagai terjemahan manusia.
- Konten editorial bilingual hanya dianggap selesai setelah kedua locale melewati pemeriksaan kelengkapan dan kualitas.

### 4.7 Accessibility and States

Komponen yang menampilkan data wajib memiliki keadaan loading, empty, error, dan populated bila keadaan tersebut relevan.

Untuk mini-game:

- Canvas bukan satu-satunya antarmuka.
- Status permainan, skor, dan instruksi tersedia sebagai teks yang dapat dibaca assistive technology.
- Kontrol mulai, pause, ulang, dan kembali adalah DOM controls.
- Keyboard dan touch memiliki jalur yang jelas.
- Reduced motion dihormati.

### 4.8 Security and Privacy

- Tidak ada API key di hasil build.
- Tidak ada data pribadi yang dikumpulkan pada MVP.
- Konten markdown diproses melalui pipeline yang aman dan tidak dimasukkan ke DOM dengan `innerHTML` tanpa sanitasi.
- Link eksternal yang mengarah ke sumber harus dapat dibedakan dari navigasi internal.
- Jika analytics ditambahkan, keputusan privasi dan disclosure harus diperbarui di PRD terlebih dahulu.

### 4.9 Verification

Minimum verification sebelum release setiap fase:

- Validator schema dan uniqueness.
- Test search, filter, query serialization, dan slug.
- Browser test untuk beranda, katalog, filter, detail, locale, dan empty state.
- Keyboard pass untuk semua kontrol utama.
- Pemeriksaan responsive pada 360 px, 768 px, 1280 px, dan 1920 px.
- Performance measurement pada page types yang disepakati.
- Pemeriksaan tidak ada request runtime ke endpoint yang tidak diizinkan.

## 5. Risks & Roadmap

### 5.1 Phased Rollout

| Fase | Tujuan | Isi | Exit criteria |
|---|---|---|---|
| Phase 0: Product and data foundation | Menghilangkan ketidakpastian sebelum UI besar | Kontrak data, validator, pipeline satu perintah, provenance, dan pemilihan 21 record yang mewakili variasi dataset | Schema dan pipeline dapat dijalankan ulang; 21 record memiliki sumber dan manifest yang valid |
| Catalog MVP | Membuktikan poros produk pada scope terkendali | Beranda dasar, katalog internal 21 record, search, filter, detail, locale UI, tentang/sumber, dan cover procedural | SC-1 sampai SC-4 dan SC-6 tercapai pada page types yang disepakati |
| Catalog v1 | Menyiapkan release publik pertama | Dataset 1.496 record, asset pipeline, optimasi image, URL dan SEO, detail yang kaya | Dataset penuh lolos validator; asset manifest lengkap; baseline performance tercapai; keputusan lisensi publik tersedia |
| Main v1 | Menambahkan lapisan rekreasi | Mini-game pertama lalu game kedua dan ketiga setelah quality gate | Setiap mini-game lolos kontrol, state, performance, dan accessibility |
| Baca v1 | Menambahkan konteks editorial | Review dan artikel terkurasi yang terhubung ke katalog, dirilis bertahap sampai target kurasi tercapai | Setiap tulisan memiliki sumber, status editorial, locale, dan link valid |

Urutan ini mempertahankan ide tiga pilar tanpa memaksa tiga produk selesai bersamaan.

### 5.2 Technical and Product Risks

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Scope tiga pilar membesar | Iterasi lambat dan kualitas tidak merata | Katalog menjadi quality gate; Main dan Baca masuk setelah jalur utama stabil |
| Dataset berubah tetapi route dan asset tidak ikut berubah | Link mati dan cover salah | Validator, manifest, checksum, dan build assertion |
| Data Wikidata tidak lengkap atau salah | Detail kehilangan kredibilitas | Provenance, empty state jujur, dan jalur koreksi manual |
| Atribusi Wikipedia tidak sesuai kebutuhan lisensi | Risiko publikasi | Tetapkan kebijakan legal dan attribution template sebelum enrichment massal |
| Artwork Steam tidak dapat dipakai secara aman | Risiko hak cipta dan perubahan CDN | Mode procedural-only dan manifest source/license |
| Ribuan halaman membuat build lambat | Feedback loop buruk | Ukur sejak Phase 0; optimasi atau ubah strategi bila melewati budget TBD |
| Terjemahan bilingual menggandakan pekerjaan | Konten tidak sinkron | UI bilingual lebih dahulu; editorial bilingual hanya setelah proses review siap |

### 5.3 Open Decisions

Keputusan berikut masih perlu persetujuan pemilik sebelum implementasi terkait dimulai:

1. Provider static hosting final: Netlify atau Vercel.
2. Lisensi source code dan aturan lisensi dataset turunan.
3. Apakah artwork Steam boleh ditambahkan setelah legal review, atau release publik tetap procedural-only.
4. Skala final dan urutan bahasa untuk editorial.

Keputusan yang sudah diambil untuk draft ini dan tidak lagi menjadi open decision:

- Catalog MVP adalah validasi internal dengan 21 record; release publik pertama menunggu Catalog v1 dengan 1.496 record.
- Main dikerjakan setelah katalog stabil dan boleh dirilis satu per satu. Target awal tetap Snake, Breakout, dan Memory Match.
- Review dan artikel memakai satu route family `/baca`.
- UI ID dan EN wajib pada Catalog MVP; deskripsi katalog menggunakan bahasa sumber atau fallback yang diberi label.
- Wikipedia dipakai sebagai sumber riset untuk tulisan ulang, bukan sebagai teks yang disalin langsung.
- Procedural cover adalah default release publik. Artwork Steam hanya dipertimbangkan setelah legal review dan manifest sumber selesai.
- Baseline performa ditetapkan setelah vertical slice diukur pada target deployment.
- Lisensi source code dan dataset turunan wajib diputuskan sebelum release publik.

### 5.4 Non-Blocking Assumptions for This Draft

- Dataset 1.496 record menjadi basis awal, tetapi jumlah tersebut bukan janji bahwa semua metadata lengkap.
- Tidak ada akun atau backend pada release awal.
- Nama `gamein` tetap digunakan untuk draft ini.
- Target deployment adalah static hosting Netlify atau Vercel; provider final belum dipilih.
- Desain visual belum dikunci karena `DESIGN.md` dan `design.pen` sudah dihapus oleh pemilik dan pembahasan desain sengaja dilakukan setelah PRD dan resource stabil.

## Appendix A: Current Evidence and Resource Readiness

### A.1 Yang sudah terverifikasi

- `data/games.json` berisi 1.496 record.
- 1.496 slug unik.
- Rentang tahun saat ini 1952 sampai 2026.
- 760 record memiliki `steamAppId`.
- Coverage report Wikipedia tersedia untuk sampel 120 record.
- Probe ringkasan Wikipedia mengembalikan 7 dari 8 sampel.
- Script riset tersedia untuk fetch, clean, fix, enrichment, dan probe.
- Graphify menghasilkan `graphify-out/GRAPH_REPORT.md`, `graph.json`, dan `graph.html`, tetapi semantic extraction untuk tiga dokumen gagal karena response model kosong. Graph tersebut hanya menjadi referensi parsial.

### A.2 Yang belum siap atau perlu diperbaiki

- Tidak ada aplikasi web source code di repository saat ini.
- Pipeline riset belum memiliki satu entry point yang reproducible.
- Asset cover dan manifest lisensinya belum ada.
- Provenance belum menjadi bagian dari schema dataset final; draft v2 menetapkan `sources` per record sebagai target.
- Angka kualitas deskripsi di PRD lama tidak seluruhnya cocok dengan dataset saat ini dan harus dihasilkan otomatis.
- Klaim `short_description` Steam 100% dari 760 belum dibuktikan oleh report yang ada; report langsung menguji lima App ID.
- Graphify sudah menghasilkan graph parsial, tetapi belum cukup lengkap untuk menggantikan audit manual karena tiga dokumen semantic tidak menghasilkan node.

### A.3 Gate sebelum workflow build

Workflow build baru dibahas setelah:

1. PRD v2 disetujui.
2. Kontrak data dan keputusan lisensi disetujui.
3. Pipeline dataset dapat dijalankan ulang dari input sampai output untuk vertical slice 21 record.
4. Resource cover memiliki manifest dan fallback procedural yang jelas.
5. Page types, locale scope, dan quality gates Catalog MVP disepakati.
