# Data Readiness Gate — Catalog v1

Tanggal: 2026-10-19 (diperbarui setelah review read-only + koreksi data)
Status: **gate selesai; data siap; sisa pekerjaan ada di Front End.**
Rencana: `docs/superpowers/plans/2026-10-19-data-readiness-gate.md`

## 1. Pertanyaan yang dijawab

Apakah dataset 1.496 record siap dipakai untuk Catalog v1, dan kalau belum, apa
yang harus ditutup lebih dulu?

Gate ini **tidak** mengubah situs. Tidak ada file di `src/` yang disentuh.
`data/games.json` juga tidak diubah (hash SHA-256 sebelum dan sesudah identik).

## 2. Metode

Semua angka di bawah diukur, bukan diperkirakan.

| Langkah | Perintah | Hasil |
|---|---|---|
| Pindai cakupan 1.496 QID | `python .cache/gate/scan-coverage.py` | 10 permintaan SPARQL, 47,7 s |
| Analisis pemetaan genre/tema | `python .cache/gate/analyse-mapping.py` | — |
| Pengayaan live | `python research/run_data_readiness.py ...` | 640,9 s, 1.496 record |
| Koreksi terkurasi | `python research/apply_corrections.py ...` | 40 genre + 34 tahun/deskripsi |
| Validasi kontrak | `python research/validate_dataset.py --input data/enriched/games.json --require-sources` | **PASS** |
| Test Python | `python -m unittest discover -s research/tests -t .` | **126 lulus** |
| Test web | `npx vitest run` | **113 lulus** |
| Cek Astro | `npm run check` | 0 error / 0 warning / 0 hint |
| Build | `npm run build` | 193 halaman |

## 3. Cakupan sumber (diukur pada seluruh 1.496 record)

| Dimensi | Sumber | Cakupan |
|---|---|---|
| Artikel Wikipedia Inggris | sitelink enwiki | **1.494/1.496 (99,9%)** |
| Artikel Wikipedia Indonesia | sitelink idwiki | 635/1.496 (42,4%) |
| Genre | Wikidata P136 | 1.494/1.496 (99,9%) |
| Platform | Wikidata P400 | 1.495/1.496 (99,9%) |
| Tanggal rilis | Wikidata P577 | **1.496/1.496 (100%)** |
| Steam App ID | Wikidata P1733 | 760/1.496 (50,8%) |
| Tema (main subject) | Wikidata P921 | **112/1.496 (7,5%)** |

Kesimpulan langsung: **tema tidak bisa diambil dari Wikidata.** P921 hanya
mengisi 7,5% record, dan isinya pun bukan taksonomi tema game yang konsisten
("World War II", "association football", "zombie", "cloning", "hacking").

## 4. Kondisi sebelum

| Field | Kondisi |
|---|---|
| `sources` | **0/1.496** record punya provenance |
| `description` | median **23 karakter**, p95 65, maksimum 105 |
| Deskripsi stub `"<tahun> video game"` | **971 record (64,9%)** |
| Deskripsi < 20 karakter | 667 record |
| `themes` kosong | **1.042/1.496 (69,6%)** |
| `genres` kosong | 40 record |
| `platforms` kosong | 1 record |

Dua hal ini melanggar PRD secara langsung:

- PRD §316: "Dataset final harus memiliki provenance per record melalui field
  `sources`." → dilanggar 1.496 kali.
- PRD §101: detail menampilkan "deskripsi dengan provenance". Deskripsi 23
  karakter tidak bisa disebut deskripsi yang layak.

## 5. Kondisi sesudah

| Metrik | Sebelum | Sesudah |
|---|---|---|
| `sources` terisi | 0/1.496 | **1.496/1.496 (100%)** |
| Punya `summary` (teks Wikipedia) | 0 | **1.494/1.496 (99,87%)** |
| Panjang ringkasan (median) | 23 char (`description`) | **1.464,5 char** |
| Panjang ringkasan p95 / maks | 65 / 105 | **1.979 / 2.000** |
| `genres` kosong | 40 record | **0 record** |
| Ukuran dataset | 772.051 byte | 3.843.091 byte |

Sebaran bahasa ringkasan: **en 1.490, id 4**. Bahasa Inggris dipilih lebih dulu
karena cakupannya 99,9% versus 42,4%. PRD §50 dan §346 mengizinkan bahasa sumber
asalkan diberi label, jadi ini tidak melanggar. Teks **tidak diterjemahkan**.

Dua record tanpa ringkasan, semuanya beralasan:

| Record | Alasan |
|---|---|
| Snake (1976) | Tidak punya sitelink Wikipedia sama sekali |
| Harry Potter and the Philosopher's Stone (2001) | Sitelink menunjuk halaman disambiguasi (novel/film/game) |

Dua record yang semula tanpa ringkasan berhasil diselamatkan oleh fallback nama
record: **Fate/stay night** (sitelink "Stay Night" tidak punya halaman, artikel
ada di judul "Fate/Stay Night") dan **Kingdom Hearts 358/2 Days** (artikel
Inggris disambiguasi, artikel Indonesia tepat).

Record yang ditolak secara eksplisit: **2 disambiguasi**, **2 tidak tepercaya**
(keduanya karena redirect ke topik yang lebih luas), **2 redirect**.

## 6. Temuan 1 — "Tema" bukan tema

Ini temuan paling penting, dan bukan sekadar "data kurang".

`research/clean_wikidata.py` menurunkan tema dari **label genre yang gagal
dipetakan** ke genre kanonik:

```python
theme_source = raw_themes if raw_themes is not None else raw_genres
game["themes"] = _classify_or_preserve(theme_source, THEME_MAP, CANONICAL_THEMES)
```

Akibatnya, di 454 record yang punya tema, **0 record** memiliki irisan antara
tema dan genre. Artinya tema bukan dimensi kedua yang independen, melainkan
"sisa" dari taksonomi genre.

Contoh yang menunjukkan masalahnya:

| Label genre mentah | Jadi genre | Jadi tema |
|---|---|---|
| `science fiction video game` (125) | — (tidak terpetakan) | Sci-Fi |
| `post-apocalyptic video game` (81) | — | Sci-Fi |
| `video game with LGBT character` (61) | — | **Inclusive** |
| `association football video game` (56) | Sports | **Sports** (duplikat genre) |

Jadi "Sports" muncul sebagai genre **dan** tema. "Inclusive" bukan tema naratif,
itu penanda konten. Sementara 1.042 record tidak punya tema sama sekali.

**Status terhadap PRD:** PRD §130 secara eksplisit mengizinkan filter tema
memiliki status `tidak tercatat` "karena banyak record belum memiliki tema".
Jadi kondisi ini **tidak melanggar PRD**. Yang bermasalah adalah maknanya, bukan
kelengkapannya.

**Keputusan user (2026-10-19):** tema **tidak dipakai sebagai dimensi UI** di
Catalog v1. Field `themes` tetap disimpan di dataset (tidak dihapus, tidak
diubah) supaya bisa dipakai lagi kalau taksonomi tema yang benar sudah ada.
Artinya: tidak ada filter tema, tidak ada badge tema. Genre, platform, dan era
tetap menjadi dimensi jelajah.

## 7. Temuan 2 — 40 record kehilangan seluruh genre

223 label genre mentah dipetakan ke 19 genre kanonik. Label yang tidak cocok
dengan tabel kata kunci **dibuang tanpa jejak**, sehingga 40 record berakhir
tanpa genre sama sekali:

```
Arkanoid (1986), Solitaire (1989), Tamagotchi (1996), Driver (1999),
Neopets (1999), Pokémon Pinball (1999), Super Smash Bros. (1999),
Microsoft Train Simulator (2001), Super Smash Bros. Melee (2001),
Dinosaur King (2005), Nintendogs (2005), Chess Titans (2006), Wii Fit (2007),
PlayStation Home (2008), Super Smash Bros. Brawl (2008), ... (40 total)
```

Record tanpa genre tidak akan muncul di filter genre mana pun. Ini cacat data
yang kelihatan oleh pengguna.

**Perbaikan (2026-10-19, disetujui user):** 40 record tersebut diberi genre
kanonik lewat `research/corrections/genres.json`, masing-masing dengan bukti
kalimat dari ringkasan Wikipedia record itu (mis. "Super Smash Bros. is a 1999
crossover **fighting** game" → Fighting). Tidak ada genre baru yang dibuat:
semua 40 masuk ke 20 genre kanonik yang sudah ada. Hasil: **0 record tanpa
genre**.

## 8. Konsekuensi lisensi (wajib dibaca sebelum rilis)

| Sumber | Lisensi | Kewajiban |
|---|---|---|
| Wikidata | **CC0** | Tidak ada |
| Wikipedia (en/id) | **CC BY-SA 4.0** | Atribusi + tautan sumber per record, dan teks turunan tetap CC BY-SA |

Yang sudah dilakukan pipeline:

- Setiap record menyimpan `summarySource` berisi `title`, `url`, `lang`,
  `license: "CC BY-SA 4.0"`, dan `retrievedAt`.
- Setiap record menyimpan `sources` berisi entri `wikidata` (CC0, tanggal
  baseline **2026-10-12**) dan, bila dipakai, entri `wikipedia` dengan lisensi,
  URL, dan tanggal fetch **2026-10-19**. Dua tanggal ini sengaja dipisah karena
  metadata dan teks diambil pada waktu yang berbeda.

Yang **belum** dilakukan dan harus ada sebelum rilis publik:

- Menampilkan atribusi + tautan artikel sumber di halaman detail.
- Menampilkan label lisensi CC BY-SA pada teks yang dikutip.
- Halaman kebijakan lisensi yang menyatakan bagian teks mana yang CC BY-SA.

Tanpa tiga hal itu, situs memakai teks CC BY-SA tanpa memenuhi atribusi.

`short_description` Steam **tidak** dipakai (PRD §235). Pipeline hanya memakai
Steam App ID sebagai metadata referensi.

## 9. Vonis gate

| Aspek | Status | Alasan |
|---|---|---|
| Provenance (`sources`) | **SIAP** | 1.496/1.496 valid; `retrievalMode: live` untuk data yang benar-benar diambil live, tanggal nyata 2026-10-19 |
| Deskripsi/ringkasan | **SIAP sebagai data** | 99,87% punya ringkasan, median 1.464,5 karakter |
| Genre | **SIAP** | 0 record tanpa genre; 40 record terisi lewat koreksi terkurasi |
| Tema | **TIDAK DIPAKAI sebagai dimensi** | 69,6% kosong; taksonomi tumpang tindih dengan genre. Diputuskan tidak dipakai di UI Catalog v1 |
| Platform / era / tanggal | **SIAP** | 99,9% / 100% |

**Vonis:** data **siap** untuk Catalog v1 dari sisi provenance, deskripsi, dan
genre. Yang masih tersisa **bukan** pekerjaan data:

1. **Integrasi UI** — halaman detail harus merender `summary` + atribusi lisensi
   CC BY-SA per record (disetujui user: per-record di halaman detail). Ini
   pekerjaan Front End dan **belum dikerjakan**.

Selama nomor 1 belum dikerjakan, menukar `data/fixtures/catalog-21.json` ke
dataset 1.496 record hanya akan menghasilkan 1.496 halaman tanpa teks ringkasan
dan tanpa atribusi.

## 10. Integritas hasil

| Pemeriksaan | Hasil |
|---|---|
| Hash `data/games.json` sebelum vs sesudah | **identik** (`CC823B01…B48331`) |
| Jumlah record output | 1.496 (sama) |
| Himpunan dan urutan ID | identik |
| Record berubah di `data/corrected/games.json` | 72 (persis yang ada di file koreksi, 0 di luar itu) |
| `validate_catalog(require_sources=True)` | PASS, 0 error |
| Duplikat ID / slug | 0 / 0 |
| Entri `sources` tidak valid | 0 |
| Ringkasan dengan kecocokan nama 1,00 | **1.492 dari 1.494** |
| Ringkasan dengan kecocokan judul 1,00 | **1.493 dari 1.494** |
| Ringkasan dengan max(nama, judul) 1,00 | **1.494 dari 1.494** |
| Record tanpa ringkasan | 2 (Snake, Harry Potter, lihat §5) |
| Re-run offline byte-identik dengan run live | **ya** (`36085B55…9F5D39`) |

Catatan kejujuran: angka 1.490/1.491 pada versi laporan sebelumnya **tidak bisa
direproduksi** dan sudah dikoreksi di atas. Tidak ada ringkasan yang berada di
kecocokan 0,50; Pokémon Yellow cocok 1,00 pada nama maupun judul (artikel
"Pokémon Red, Blue, and Yellow" memuat kata "Pokémon" dan "Yellow").

## 11. Bug yang ditemukan dan diperbaiki selama gate

| Bug | Dampak | Perbaikan |
|---|---|---|
| Provenance lama menstempel `retrievedAt = date.today()` walau data dari snapshot | Tanggal sumber palsu | `research/provenance.py` memisahkan `live` vs `offline-snapshot`; re-run offline memakai tanggal live asli dari `meta.json` |
| Guard ringkasan terlalu ketat (mencocokkan nama persis) | 11 ringkasan sah ditolak (nama Jepang/romanisasi, "simulator" tanpa kata "game", nama bersuffix kurung) | Pencocokan token + judul artikel |
| `_tokens` membuang tahun | Game bernama angka ("1942", "2048", "F1 2010") kehilangan semua token dan ditolak | Tahun dipertahankan sebagai token |
| Redirect ke topik lebih luas diterima | "Freddy Fazbear's Pizzeria Simulator" memakai ringkasan franchise FNaF | Redirect butuh kecocokan ≥0,75; record itu kini memakai artikel Indonesia yang tepat |
| HTTP 429 Wikimedia tidak ditangani | Run pertama gagal di batch 19 | Hormati `Retry-After`, backoff eksponensial, jeda 1 s, cache per batch (resume) |

## 12. Yang belum terverifikasi

- Angka waktu (640,9 s live) adalah mesin lokal, bukan CI.
- Belum ada review manusia menyeluruh atas 1.494 ringkasan. Yang diperiksa:
  8 sampel acak, 15 kecocokan terlemah, 2 record tanpa ringkasan, dan seluruh
  13 record yang semula ditolak.
- Ringkasan berbahasa Indonesia hanya 4 record; kualitas fallback id belum diuji
  dalam jumlah besar.
- Dampak ukuran dataset (3,84 MB) terhadap waktu build Catalog v1 belum diukur
  ulang. Perkiraan: setiap halaman detail bertambah ±2 KB.
- Belum diuji apakah ada ringkasan yang mengandung spoiler berat atau kalimat
  yang tidak layak tampil di halaman publik.
- **21+ record punya `description` yang tahunnya berbeda dari `year`** (34
  ditemukan pada pemeriksaan ini, semuanya sudah dikoreksi). Pola ini berasal
  dari Wikidata: `description` adalah label bebas, bukan field terstruktur.
  Pengawasan ke depan: `research/apply_corrections.py` menolak dataset yang
  deskripsinya diawali tahun berbeda dari `year`.
- 6 record kini punya `firstRelease: null` karena tahunnya dikoreksi tetapi
  tanggal pastinya belum diverifikasi ulang dari sumber (lihat §15).
- Tema tidak dipakai di UI, tetapi field `themes` masih berisi 10 nilai turunan
  genre. Kalau nanti dipakai, taksonominya harus didefinisikan ulang.

## 13. Cara mereproduksi

```powershell
# 1. Pindai cakupan (butuh jaringan, ~48 s)
python .cache/gate/scan-coverage.py

# 2. Jalankan pengayaan live (butuh jaringan, ~11 menit pertama kali)
python research/run_data_readiness.py `
  --input data/games.json `
  --output data/enriched/games.json `
  --report data/enriched/readiness.json `
  --cache .cache/data-readiness

# 3. Terapkan koreksi terkurasi (tanpa jaringan, <1 s)
python research/apply_corrections.py `
  --input data/games.json `
  --output data/corrected/games.json

# 4. Ulangi pengayaan tanpa jaringan di atas input terkoreksi (~0,5 s)
python research/run_data_readiness.py `
  --input data/corrected/games.json `
  --output data/enriched/games.json `
  --report data/enriched/readiness.json `
  --cache .cache/data-readiness --offline

# 5. Validasi kontrak
python research/validate_dataset.py --input data/enriched/games.json --require-sources

# 6. Test
python -m unittest discover -s research/tests -t .
```

Urutan 3 sebelum 4 penting: `data/games.json` adalah baseline yang dibekukan,
`data/corrected/games.json` adalah baseline + koreksi, dan `data/enriched/games.json`
adalah hasil akhir yang dipakai Catalog v1.

## 14. Perbaikan pasca-review read-only

Review read-only menemukan 1 CRITICAL, 3 HIGH, 4 MEDIUM, dan 4 LOW. Semua
ditangani; satu rekomendasi (syarat tahun) sengaja **tidak** diterapkan karena
diukur merugikan.

| Temuan | Perbaikan | Bukti |
|---|---|---|
| **C-1** cache korup ditelan jadi `{}`, output 0 ringkasan tetap ditulis | Cache korup kini gagal keras; gate cakupan ≥95% sebelum menulis; `--allow-partial` untuk melewati secara eksplisit; guard tolak-shrink | `test_corrupt_*_cache_is_refused`, `test_empty_cache_offline_fails_the_coverage_gate`, `test_allow_partial_waives_the_gate_and_is_recorded` |
| **H-1** `--output` boleh sama dengan `--input` | Semua path (input/output/report/cache) wajib berbeda, dicek via `resolve()` sebelum tulis | `test_output_aliasing_input_is_refused_before_any_write` |
| **H-2** run tanpa jaringan menstempel `live` + tanggal hari ini | `live` hanya bila benar-benar ada request; `meta.json` hanya ditulis setelah fetch sukses; run cache-only tetap `offline-snapshot` dengan tanggal meta | `test_cache_only_run_is_not_labelled_live`, `test_offline_rerun_after_live_keeps_live_data_provenance` |
| **H-3** pencocokan substring ("oni" di "Sonic") | Pencocokan token dengan batas kata; kata medium ("game") juga whole-word | `test_does_not_match_word_inside_another_word`, `test_game_word_does_not_match_inside_gameplay` |
| **M-1** path bebas keluar project | `main()` menolak path di luar root project | `test_cli_refuses_paths_outside_the_project` |
| **M-2** cache tidak atomik/BOM, cache sitelink tidak diperluas | `research/jsonio.py` (atomik + toleran BOM) dipakai semua cache; QID baru diambil lalu disimpan | `test_bom_encoded_cache_files_are_read`, `test_sitelink_cache_is_extended_for_new_qids` |
| **M-3** `readiness.json` selalu `valid:true`, path absolut bocor | `valid` dihitung, ada objek `validation` + `gate`, path ditulis relatif ke project | isi `data/enriched/readiness.json` |
| **M-4** angka laporan tidak bisa direproduksi | §5/§10 dikoreksi dan diukur ulang | laporan ini |
| **L-1** data injeksi menimpa cache nyata | Injeksi hanya di memori, tidak pernah ditulis ke cache | `test_injected_data_is_not_persisted_into_the_cache` |
| **L-2** `meta.json` ditulis sebelum validasi | Ditulis hanya setelah fetch berhasil (tanggal menjelaskan cache, bukan run) | `test_cache_only_run_is_not_labelled_live` |
| **L-4** trim bisa 2.001 karakter | Jalur kalimat memakai jendela penuh; jalur elipsis menyisakan 1 karakter | `test_ellipsis_fallback_never_exceeds_cap`, `test_single_long_word_never_exceeds_cap` |
| Rekomendasi 9 — record tanpa halaman | Fallback nama record; menyelamatkan Fate/stay night + Kingdom Hearts 358/2 Days | `test_falls_back_to_summary_keyed_by_record_name`, `test_missing_sitelink_page_falls_back_to_record_name` |

**Rekomendasi yang ditolak dengan alasan terukur:** reviewer menyarankan tahun
menjadi syarat ketika nama game hanya 1 token (mis. Doom 1993 vs Doom 2016).
Diukur pada data nyata: **20 record yang benar** akan hilang (Tetris — artikel
menyebut "mid-1980s" tanpa "1984"; Minesweeper, Solitaire, Diablo, Fable, dst),
dan pada beberapa record `year` katalog sendiri yang salah (Fable 2007 vs
artikel 2004, The Crew 2013 vs 2014). Syarat tahun akan menolak artikel yang
benar karena kesalahan katalog. Yang diterapkan: batas kata (memperbaiki dua
false positive yang benar-benar terbukti), bukan syarat tahun.

### 14b. Review putaran kedua (setelah perbaikan di atas)

Reviewer read-only memverifikasi 10 klaim: **8 VERIFIED**, 2 PARTLY REFUTED,
tanpa CRITICAL/HIGH. Dua MEDIUM dan empat LOW ditindaklanjuti:

| Temuan | Tindakan |
|---|---|
| **M-1** invarian deskripsi dinyatakan lebih kuat daripada yang ditegakkan kode (54 record tanpa tahun di deskripsi lolos) | Wording dikoreksi di kode + laporan: "**bila** deskripsi menyebut tahun, tahun pertama harus sama"; 54 record tanpa tahun dibiarkan (memang tidak punya tahun di sumber) |
| **M-2** `sources[kind=wikidata]` bertanggal 2026-10-19 padahal metadata berasal dari baseline 2026-10-12 | Parameter `baseline_retrieved_at` (CLI `--baseline-retrieved-at`) memisahkan tanggal Wikipedia dan Wikidata. Kini: wikidata `2026-10-12` (1.496 entri), wikipedia `2026-10-19` (1.494 entri) |
| **L-1** guard hanya memeriksa kesamaan path, bukan containment | Output/report kini juga ditolak bila berada **di dalam** direktori cache |
| **L-2** fallback nama memakai threshold redirect terhadap judul sitelink yang salah | `lookup_title` dilacak; perbandingan redirect memakai judul yang benar-benar di-lookup |
| **L-3** `validate_dataset.py --report` menulis path absolut | Tidak diubah (alat legacy, laporan yang di-commit tidak memakainya); dicatat di sini |
| **L-4** artefak disebut "committed" padahal masih untracked | Di-commit pada checkpoint `stable-2026-10-19-v2` |

## 15. Koreksi data terkurasi (disetujui user 2026-10-19)

Dua file koreksi, keduanya wajib menyebut bukti:

| File | Isi | Hasil |
|---|---|---|
| `research/corrections/genres.json` | 40 record tanpa genre → genre kanonik + kutipan bukti | 0 record tanpa genre |
| `research/corrections/years.json` | 34 record dengan tahun deskripsi ≠ `year` | 28 deskripsi diselaraskan, 6 `year` dikoreksi |

Enam `year` yang dikoreksi (tahun diverifikasi dari kalimat pembuka Wikipedia;
tanggal pasti dikosongkan karena belum diverifikasi ulang):

| Record | year lama | year baru | Dasar |
|---|---|---|---|
| 2010 FIFA World Cup South Africa | 2007 | 2010 | Artikel: game resmi Piala Dunia 2010, diumumkan Januari 2010 |
| Fable | 2007 | 2004 | Artikel: "shipped for the Xbox in September 2004" |
| Grand Theft Auto | 1998 | 1997 | Artikel: rilis November/Desember 1997 |
| Cut the Rope | 2011 | 2010 | Artikel: 2010, iOS Oktober 2010 |
| The Crew | 2013 | 2014 | Artikel: 2014, rilis Desember 2014 |
| The Twilight Princess | 2005 | 2006 | Artikel: 2006, ditunda dari rencana November 2005 |

Sisanya (28) adalah perbedaan tahun yang sah antara rilis arcade vs port,
akses awal vs rilis penuh, atau rilis regional; `year` dipertahankan karena
berasal dari P577 (tanggal publikasi pertama), dan deskripsi diselaraskan agar
tidak menampilkan tahun yang berbeda dari badge tahun.

Invarian yang dijaga `research/apply_corrections.py`:

- setiap record punya ≥1 genre kanonik;
- **bila** `description` menyebut tahun, tahun **pertama** harus sama dengan
  `year` (tahun berikutnya boleh, mis. "2010 to 2015" atau "2005 additional
  level for the 2004 video game"). 54 record baseline tidak menyebut tahun sama
  sekali di deskripsi dan tetap dibiarkan apa adanya;
- `year` = tahun `firstRelease` bila `firstRelease` tidak null.

Bukti tambahan: `data/corrected/games.json` hanya berbeda dari baseline pada 72
record yang ada di file koreksi — 0 record lain berubah.
