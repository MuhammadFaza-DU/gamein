# Fase B — Data Readiness Gate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Membuktikan dengan angka apakah dataset 1.496 record siap untuk Catalog v1, dan menutup dua celah yang terbukti: provenance 0/1.496 dan deskripsi stub.

**Architecture:** Pipeline baru di `research/` yang bekerja pada QID yang **sudah ada** di `data/games.json` (tidak memilih ulang top-N, supaya komposisi katalog tidak berubah). Pipeline mengambil sitelink Wikipedia + ringkasan artikel, menyimpan cache mentah di `.cache/data-readiness/`, lalu menulis kandidat ke `data/enriched/games.json`. `data/games.json` tidak pernah ditimpa.

**Tech Stack:** Python 3.12 stdlib saja (urllib, json, unittest). Tidak menambah dependency.

**Spec:** `PRD.md` §50, §130, §232, §235, §275, §316, §346, §454.

## Global Constraints

- Batas biaya **Rp0**. Hanya API publik Wikimedia.
- Semua output di dalam root project. Cache di `.cache/data-readiness/`.
- **Jangan menimpa `data/games.json`.** Output kandidat terpisah.
- **Jangan menyalin `short_description` Steam** (PRD §235).
- Teks Wikipedia = CC BY-SA 4.0 → wajib atribusi per record.
- Tema **tidak diubah** (PRD §130 mengizinkan `tidak tercatat`).
- Tidak mengubah `src/` sama sekali di fase ini.
- `retrievedAt` wajib tanggal pengambilan sebenarnya, bukan `date.today()` yang dikarang.

## Review Focus

- **Provenance palsu.** Kode lama menstempel `retrievedAt = date.today()` walaupun data dari snapshot lama. Test harus gagal kalau mode bukan live tetapi tanggalnya hari ini.
- **Ringkasan salah artikel.** Sitelink bisa menunjuk halaman disambiguasi. Guard: tolak halaman disambiguasi dan tolak ringkasan yang tidak menyebut nama game atau tahunnya.
- **Komposisi katalog berubah.** Pipeline tidak boleh menambah/mengurangi QID. Test: jumlah dan himpunan ID output = input.
- **Rate limit Wikimedia.** Batch 20 judul per permintaan, jeda, retry dengan backoff, cache agar re-run tidak memanggil jaringan lagi.
- **`data/games.json` tersentuh.** Test: hash file sebelum dan sesudah run identik.

---

### Task 1: Provenance yang jujur

**Files:**
- Create: `research/provenance.py`
- Test: `research/tests/test_provenance.py`

**Interfaces:**
- Produces:
  - `wikidata_source(qid: str, retrieved_at: str, *, live: bool) -> dict`
  - `wikipedia_source(title: str, lang: str, url: str, retrieved_at: str, *, live: bool) -> dict`
  - `attach_sources(record: dict, sources: list[dict]) -> dict`
  - `RETRIEVAL_LIVE = "live"`, `RETRIEVAL_SNAPSHOT = "offline-snapshot"`

- [ ] **Step 1: Tulis test yang gagal**

```python
import unittest
from research.provenance import attach_sources, wikidata_source, wikipedia_source

class ProvenanceTests(unittest.TestCase):
    def test_wikidata_source_has_required_contract_fields(self):
        source = wikidata_source("Q42", "2026-10-19", live=True)
        self.assertEqual(source["kind"], "wikidata")
        self.assertEqual(source["id"], "Q42")
        self.assertEqual(source["url"], "https://www.wikidata.org/wiki/Q42")
        self.assertEqual(source["retrievedAt"], "2026-10-19")
        self.assertEqual(source["retrievalMode"], "live")
        self.assertEqual(source["license"], "CC0")

    def test_snapshot_mode_is_never_labelled_live(self):
        source = wikidata_source("Q42", "2026-10-19", live=False)
        self.assertEqual(source["retrievalMode"], "offline-snapshot")
        self.assertIn("not live", source["note"])

    def test_wikipedia_source_records_license_and_language(self):
        source = wikipedia_source("Pong", "en", "https://en.wikipedia.org/wiki/Pong", "2026-10-19", live=True)
        self.assertEqual(source["kind"], "wikipedia")
        self.assertEqual(source["license"], "CC BY-SA 4.0")
        self.assertEqual(source["lang"], "en")
        self.assertEqual(source["id"], "Pong")

    def test_attach_sources_replaces_existing_list_without_mutating_input(self):
        record = {"id": "Q42", "sources": [{"kind": "stale"}]}
        result = attach_sources(record, [wikidata_source("Q42", "2026-10-19", live=True)])
        self.assertEqual(result["sources"][0]["kind"], "wikidata")
        self.assertEqual(record["sources"][0]["kind"], "stale")
```

- [ ] **Step 2: Jalankan, pastikan GAGAL**

Run: `python -m unittest research.tests.test_provenance -v`
Expected: FAIL `ModuleNotFoundError: No module named 'research.provenance'`

- [ ] **Step 3: Implementasi `research/provenance.py`**

`note` untuk snapshot: `"Source was not live re-fetched during this run."` (Bahasa Inggris, konsisten dengan pipeline lama.)

- [ ] **Step 4: Jalankan, pastikan LULUS**

Run: `python -m unittest research.tests.test_provenance -v`
Expected: 4 tests OK

---

### Task 2: Pengayaan Wikipedia

**Files:**
- Create: `research/enrich_wikipedia.py`
- Test: `research/tests/test_enrich_wikipedia.py`

**Interfaces:**
- Produces:
  - `fetch_sitelinks(qids, *, query_runner=None, chunk=150) -> dict[str, dict[str, str]]` → `{qid: {"en": title, "id": title}}`
  - `fetch_summaries(titles, lang, *, http_get=None, batch=20) -> dict[str, dict]` → `{title: {"title","extract","url","lang","disambiguation"}}`
  - `enrich_records(records, sitelinks, summaries, retrieved_at, *, live=True) -> tuple[list[dict], dict]`
  - `MAX_SUMMARY_CHARS = 2000`
  - `summary_is_trustworthy(extract, name, year) -> bool`

- [ ] **Step 1: Tulis test yang gagal**

```python
import unittest
from research.enrich_wikipedia import enrich_records, summary_is_trustworthy

RECORD = {"id": "Q1", "name": "Pong", "year": 1972, "description": "1972 video game", "sources": []}

class SummaryGuardTests(unittest.TestCase):
    def test_accepts_extract_that_names_the_game(self):
        self.assertTrue(summary_is_trustworthy("Pong is a 1972 sports video game.", "Pong", 1972))

    def test_accepts_extract_that_names_the_year(self):
        self.assertTrue(summary_is_trustworthy("A landmark arcade title from 1972.", "Pong", 1972))

    def test_rejects_unrelated_extract(self):
        self.assertFalse(summary_is_trustworthy("Pong is a traditional Chinese game.", "Pong", 1972))

    def test_rejects_empty(self):
        self.assertFalse(summary_is_trustworthy("", "Pong", 1972))

class EnrichTests(unittest.TestCase):
    def test_adds_summary_and_both_sources(self):
        sitelinks = {"Q1": {"en": "Pong"}}
        summaries = {"Pong": {"title": "Pong", "extract": "Pong is a 1972 sports video game developed by Atari.", "url": "https://en.wikipedia.org/wiki/Pong", "lang": "en", "disambiguation": False}}
        records, stats = enrich_records([dict(RECORD)], sitelinks, summaries, "2026-10-19")
        record = records[0]
        self.assertEqual(record["summary"], "Pong is a 1972 sports video game developed by Atari.")
        self.assertEqual(record["summaryLang"], "en")
        self.assertEqual(record["summarySource"]["license"], "CC BY-SA 4.0")
        kinds = [source["kind"] for source in record["sources"]]
        self.assertEqual(kinds, ["wikidata", "wikipedia"])
        self.assertEqual(stats["with_summary"], 1)

    def test_rejects_disambiguation_page(self):
        sitelinks = {"Q1": {"en": "Pong"}}
        summaries = {"Pong": {"title": "Pong", "extract": "Pong may refer to:", "url": "u", "lang": "en", "disambiguation": True}}
        records, stats = enrich_records([dict(RECORD)], sitelinks, summaries, "2026-10-19")
        self.assertNotIn("summary", records[0])
        self.assertEqual([s["kind"] for s in records[0]["sources"]], ["wikidata"])
        self.assertEqual(stats["rejected_disambiguation"], 1)

    def test_falls_back_to_indonesian_article(self):
        sitelinks = {"Q1": {"id": "Pong"}}
        summaries = {"Pong": {"title": "Pong", "extract": "Pong adalah permainan video tahun 1972.", "url": "https://id.wikipedia.org/wiki/Pong", "lang": "id", "disambiguation": False}}
        records, _ = enrich_records([dict(RECORD)], sitelinks, summaries, "2026-10-19")
        self.assertEqual(records[0]["summaryLang"], "id")

    def test_prefers_english_over_indonesian(self):
        sitelinks = {"Q1": {"en": "Pong", "id": "Pong_id"}}
        summaries = {
            "Pong": {"title": "Pong", "extract": "Pong is a 1972 sports video game.", "url": "en", "lang": "en", "disambiguation": False},
            "Pong_id": {"title": "Pong_id", "extract": "Pong adalah permainan video 1972.", "url": "id", "lang": "id", "disambiguation": False},
        }
        records, _ = enrich_records([dict(RECORD)], sitelinks, summaries, "2026-10-19")
        self.assertEqual(records[0]["summaryLang"], "en")

    def test_does_not_change_record_count_or_ids(self):
        records, _ = enrich_records([dict(RECORD), {**RECORD, "id": "Q2", "name": "Other", "year": 1990}], {}, {}, "2026-10-19")
        self.assertEqual([r["id"] for r in records], ["Q1", "Q2"])

    def test_summary_is_capped_at_sentence_boundary(self):
        long_text = ("Pong is a 1972 sports video game. " * 200).strip()
        sitelinks = {"Q1": {"en": "Pong"}}
        summaries = {"Pong": {"title": "Pong", "extract": long_text, "url": "u", "lang": "en", "disambiguation": False}}
        records, _ = enrich_records([dict(RECORD)], sitelinks, summaries, "2026-10-19")
        self.assertLessEqual(len(records[0]["summary"]), 2000)
        self.assertTrue(records[0]["summary"].endswith("."))
```

- [ ] **Step 2: Jalankan, pastikan GAGAL**

Run: `python -m unittest research.tests.test_enrich_wikipedia -v`
Expected: FAIL module belum ada.

- [ ] **Step 3: Implementasi `research/enrich_wikipedia.py`**

Aturan:
- Sitelink SPARQL per chunk 150 QID, hanya `schema:about` + `schema:isPartOf` untuk en/id.
- Ringkasan lewat `action=query&prop=extracts|pageprops&exintro&explaintext&exlimit=max&redirects` (batch 20).
- Cache: satu file JSON per bahasa di `.cache/data-readiness/summaries-<lang>.json`, ditulis setelah tiap batch supaya bisa dilanjutkan.
- Retry 3x dengan backoff 4/8/12 detik.
- `summary_is_trustworthy`: normalisasi teks (lowercase, buang diakritik), terima bila memuat nama game ATAU tahun.
- Potong di batas kalimat terakhir sebelum `MAX_SUMMARY_CHARS`.
- Preferensi bahasa: `en` lalu `id`.

- [ ] **Step 4: Jalankan, pastikan LULUS**

Run: `python -m unittest research.tests.test_enrich_wikipedia -v`
Expected: 10 tests OK

---

### Task 3: Orkestrator + jaminan input tidak berubah

**Files:**
- Create: `research/run_data_readiness.py`
- Test: `research/tests/test_run_data_readiness.py`

**Interfaces:**
- Produces:
  - `run(input_path, output_path, report_path, cache_dir, *, retrieved_at, offline=False) -> dict`
  - CLI: `python research/run_data_readiness.py --input data/games.json --output data/enriched/games.json --report data/enriched/readiness.json --cache .cache/data-readiness`

- [ ] **Step 1: Tulis test yang gagal**

```python
import hashlib, json, tempfile, unittest
from pathlib import Path
from research.run_data_readiness import run

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf-8")

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

RECORDS = [
    {"id": "Q1", "name": "Pong", "slug": "pong", "year": 1972, "description": "1972 video game",
     "firstRelease": "1972-11-29", "genres": ["Sports"], "themes": [], "developers": [], "publishers": [],
     "platforms": ["Arcade"], "series": []},
]

class RunTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.input = self.tmp / "games.json"
        write(self.input, RECORDS)
        self.output = self.tmp / "enriched" / "games.json"
        self.report = self.tmp / "enriched" / "readiness.json"

    def test_input_file_is_never_modified(self):
        before = digest(self.input)
        run(self.input, self.output, self.report, self.tmp / "cache",
            retrieved_at="2026-10-19", offline=True,
            sitelinks={"Q1": {"en": "Pong"}},
            summaries={"Pong": {"title": "Pong", "extract": "Pong is a 1972 sports video game.",
                                "url": "https://en.wikipedia.org/wiki/Pong", "lang": "en", "disambiguation": False}})
        self.assertEqual(digest(self.input), before)

    def test_writes_valid_catalog_with_sources_and_summary(self):
        report = run(self.input, self.output, self.report, self.tmp / "cache",
                     retrieved_at="2026-10-19", offline=True,
                     sitelinks={"Q1": {"en": "Pong"}},
                     summaries={"Pong": {"title": "Pong", "extract": "Pong is a 1972 sports video game.",
                                         "url": "https://en.wikipedia.org/wiki/Pong", "lang": "en", "disambiguation": False}})
        data = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertEqual(len(data), 1)
        self.assertTrue(data[0]["sources"])
        self.assertEqual(data[0]["summary"], "Pong is a 1972 sports video game.")
        self.assertTrue(report["valid"])
        self.assertEqual(report["record_count"], 1)

    def test_offline_mode_marks_provenance_as_snapshot(self):
        run(self.input, self.output, self.report, self.tmp / "cache",
            retrieved_at="2026-10-19", offline=True, sitelinks={}, summaries={})
        data = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "offline-snapshot")

    def test_live_mode_marks_provenance_as_live(self):
        run(self.input, self.output, self.report, self.tmp / "cache",
            retrieved_at="2026-10-19", offline=False, sitelinks={}, summaries={})
        data = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "live")

    def test_report_counts_coverage(self):
        report = run(self.input, self.output, self.report, self.tmp / "cache",
                     retrieved_at="2026-10-19", offline=True, sitelinks={}, summaries={})
        self.assertEqual(report["coverage"]["records"], 1)
        self.assertEqual(report["coverage"]["with_summary"], 0)
        self.assertEqual(report["coverage"]["with_sources"], 1)
```

- [ ] **Step 2: Jalankan, pastikan GAGAL**

Run: `python -m unittest research.tests.test_run_data_readiness -v`

- [ ] **Step 3: Implementasi**

- `sitelinks`/`summaries` boleh diinjeksi (untuk test) atau diambil live.
- Mode `offline=True` memakai cache saja, tidak menyentuh jaringan.
- Tulis laporan JSON berisi: `records`, `with_summary`, `summary_lang`, `rejected_disambiguation`, `rejected_untrusted`, `missing_sitelink`, `seconds`, `valid`, `retrieval_mode`.
- Validasi dengan `validate_catalog(require_sources=True)`; gagal → jangan tulis output.
- Tulis output atomik (tmp + replace), sama seperti `run_pipeline`.

- [ ] **Step 4: Jalankan, pastikan LULUS**

Run: `python -m unittest research.tests.test_run_data_readiness -v`

- [ ] **Step 5: Jalankan seluruh test Python**

Run: `python -m unittest discover -s research/tests -t .`
Expected: semua lulus (39 lama + baru).

---

### Task 4: Jalankan live pada 1.496 record

- [ ] **Step 1: Jalankan**

```
python research/run_data_readiness.py ^
  --input data/games.json ^
  --output data/enriched/games.json ^
  --report data/enriched/readiness.json ^
  --cache .cache/data-readiness
```

- [ ] **Step 2: Ukur hasil sebenarnya**

Laporkan: jumlah `summary` terisi, sebaran bahasa, jumlah ditolak (disambiguasi/tidak tepercaya), jumlah tanpa sitelink, waktu total, ukuran file.

- [ ] **Step 3: Verifikasi integritas**

- `git diff --stat data/games.json` → kosong (file tidak berubah).
- Himpunan ID output = himpunan ID input.
- Semua record punya `sources` valid.
- Sampel 10 record diperiksa manual: ringkasan cocok dengan game-nya.

---

### Task 5: Laporan gate + checkpoint

**Files:**
- Create: `research/reports/data-readiness-gate.md`
- Modify: `CHECKPOINT.md`

- [ ] **Step 1: Tulis laporan**

Wajib memuat: metrik sebelum/sesudah, temuan tema (0/454 beririsan dengan genre; P921 hanya 7,5%), temuan 40 record kehilangan genre, keputusan lisensi CC BY-SA dan konsekuensinya, serta daftar yang belum terverifikasi.

- [ ] **Step 2: Reviewer read-only**

Subagent terpisah memverifikasi klaim dan mencari bug.

- [ ] **Step 3: Perbaiki temuan, lalu ulangi verifikasi**

- [ ] **Step 4: Berhenti, minta approval, tawarkan commit + tag**
