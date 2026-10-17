# Phase 0 Preflight Data Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyiapkan resource data yang dapat diulang, kontrak record yang tervalidasi, provenance per record, fixture 21 game, dan manifest cover procedural untuk menjadi input Design System serta Front End.

**Architecture:** Pipeline riset tetap berbasis Python dan JSON. Data contract menjadi boundary tunggal antara script riset dan calon aplikasi. Pipeline memakai path eksplisit dari root repository, menghasilkan output atomik, dan tidak menimpa dataset final ketika validasi gagal. Fixture 21 record dipilih secara deterministik dari dataset saat ini dan menyimpan metadata pemilihan agar hasilnya dapat diaudit.

**Tech Stack:** Python 3.12.10, standard library Python, JSON, `unittest`, PowerShell untuk command Windows. Tidak ada database, backend runtime, package baru, atau layanan berbayar pada fase ini.

**Spec:** `PRD.md`, terutama bagian `4.2 Data Contract`, `4.3 Provenance and Licensing`, `4.4 Asset Pipeline`, `5.1 Phased Rollout`, dan `A.3 Gate sebelum workflow build`.

## Global Constraints

- Semua file yang dibuat atau diubah harus berada di `D:\Progamming\Project dan SourceCode\WEBB\gamein`.
- Temporary files, test working directories, verifier scratch, dan bytecode juga harus berada di dalam project, misalnya `.cache/phase0-tests/`. Jangan memakai OS temporary directory di luar project.
- Fase ini hanya Preflight. Jangan membuat atau mengubah UI, `.pen`, database, backend, konfigurasi Netlify, repository GitHub, atau remote Git.
- Gunakan fixture 21 record untuk validasi internal. Jangan mengganti `data/games.json` dengan subset.
- Dataset final yang sudah ada tidak boleh ditimpa oleh proses yang gagal atau menghasilkan record lebih sedikit tanpa flag eksplisit dan approval user.
- Semua field array katalog dinormalisasi menjadi array kosong bila sumber tidak memiliki key. `steamAppId` tetap optional integer.
- Setiap record yang keluar dari pipeline Phase 0 memiliki `sources` berupa daftar sumber per record. Provenance per field belum diwajibkan.
- Wikipedia hanya digunakan sebagai sumber riset untuk tulisan ulang. Jangan menyalin ringkasan Wikipedia ke output katalog pada fase ini.
- Cover procedural adalah strategi default. Manifest hanya mendeskripsikan aset yang direncanakan, bukan mengklaim file cover sudah ada.
- Tidak ada secret, API key, token, atau credential yang ditulis ke repository.
- Batas biaya project adalah Rp0 mutlak. Jangan menambahkan layanan berbayar atau dependency berbayar.
- Jangan commit, tag, push, membuat remote, atau membuat repository GitHub tanpa persetujuan eksplisit pada checkpoint.
- Setiap task harus memiliki test atau verifikasi yang dijalankan sebelum checkpoint.

## Review Focus

- **Record dengan key array hilang versus array kosong:** normalizer harus menghasilkan bentuk yang konsisten tanpa mengubah fakta bahwa data sumber tidak tersedia. Test di Task 1 menggunakan record yang kehilangan `developers`, `publishers`, `platforms`, dan `series`.
- **Duplicate ID dan slug:** validator harus menolak duplicate sebelum fixture atau output final dibuat. Test di Task 1 harus memeriksa kedua jenis duplicate secara terpisah.
- **Fixture deterministik:** menjalankan selector dua kali pada input dan selector version yang sama harus menghasilkan ID dan urutan yang sama. Test di Task 3 memverifikasi ini.
- **Dataset strata tidak seimbang:** selector tidak boleh menduplikasi atau mengarang game untuk memenuhi quota. Test di Task 3 memakai dataset aktual dan memverifikasi bucket 1950-an/1960-an dipertahankan apa adanya. Karena kapasitas aktual di bawah batas tiga per dekade adalah 21, fixture Phase 0 memakai 21 record.
- **Provenance yang hilang:** mode `--require-sources` harus menolak record tanpa `sources`, URL atau identifier sumber yang valid, dan `retrievedAt` yang tidak berbentuk tanggal ISO. Test di Task 2 memverifikasi kegagalan ini.
- **Eksekusi dari working directory berbeda:** command pipeline dan validator harus tetap menemukan root project saat dipanggil dari folder lain. Test CLI di Task 2 dan Task 4 menjalankan command dengan `cwd` berbeda.
- **Kegagalan pipeline tidak merusak output lama:** simulasi stage gagal harus mempertahankan file output sebelumnya. Test di Task 2 memverifikasi output atomik.

---

### Task 1: Data Contract and Validator

**Files:**
- Create: `research/data_contract.py`
- Create: `research/validate_dataset.py`
- Create: `research/tests/test_data_contract.py`
- Create: `research/tests/__init__.py`
- Modify: `.gitignore` only if the test or validator introduces a local report/cache path that is not already ignored

**Interfaces:**
- Consumes: JSON records from `data/games.json` or an explicit input path.
- Produces: `normalize_record(record: Mapping[str, Any]) -> dict[str, Any]`, `validate_record(record: Mapping[str, Any], require_sources: bool = False) -> list[str]`, and `validate_catalog(records: Sequence[Mapping[str, Any]], require_sources: bool = False) -> ValidationReport`.
- `ValidationReport` must expose at least `record_count`, `errors`, `duplicate_ids`, `duplicate_slugs`, and `field_counts` so later reports do not reimplement validation logic.
- CLI: `python research/validate_dataset.py --input <path> [--require-sources] [--report <path>]` returns exit code `0` only when validation passes and `1` when validation fails.

- [ ] **Step 1: Write failing unit tests for normalization and required fields**

  Add tests for:
  - a complete record remaining semantically unchanged after normalization;
  - missing array keys becoming `[]` for `genres`, `themes`, `developers`, `publishers`, `platforms`, and `series`;
  - `steamAppId` remaining optional;
  - missing `id`, `name`, `slug`, `year`, `description`, or `firstRelease` producing an error;
  - invalid year, non-ISO `firstRelease`, and non-list array fields producing errors.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run: `python -m unittest research.tests.test_data_contract -v`

  Expected: FAIL because `research.data_contract` and its validator interfaces do not exist yet.

- [ ] **Step 3: Implement the contract and validator**

  Implement the exact interfaces above using only the Python standard library. Keep normalization pure. Do not silently invent display values such as `Unknown`. Treat a missing optional array as empty while preserving validation counts for missing versus present fields.

- [ ] **Step 4: Run the focused test and verify it passes**

  Run: `python -m unittest research.tests.test_data_contract -v`

  Expected: all focused contract tests PASS.

- [ ] **Step 5: Validate the current dataset without requiring the future `sources` field**

  Run: `python research/validate_dataset.py --input data/games.json --report .cache/phase0-current-dataset.md`

  Expected: exit `0`; report shows 1,496 records, 1,496 unique IDs, 1,496 unique slugs, and the current missing/empty field counts. The command must not modify `data/games.json`.

### Task 2: Reproducible Research Pipeline and Provenance

**Files:**
- Modify: `research/fetch_wikidata.py`
- Modify: `research/clean_wikidata.py`
- Modify: `research/fix_dataset.py`
- Modify: `research/enrich_steam_appid.py`
- Create: `research/run_pipeline.py`
- Create: `research/tests/test_pipeline.py`
- Modify: `.gitignore` if needed for temporary pipeline files under `.cache/phase0-pipeline/`

**Interfaces:**
- Consumes: Wikidata responses for a live run, or explicit local intermediate JSON paths for tests.
- Produces: one callable stage per existing operation and one orchestrator `run_pipeline(count: int, output_path: Path, work_dir: Path, enrich_steam: bool = True, *, allow_shrink: bool = False, ...) -> PipelineReport`.
- CLI: `python research/run_pipeline.py --count <n> --output <path> --work-dir <path> [--skip-steam] [--allow-shrink]`. Flag shrink tidak boleh dipakai pada dataset utama tanpa persetujuan pemilik.
- Every stage must accept input/output paths instead of relying on the current working directory or hardcoded names.
- The final stage must add a Wikidata source entry to each record, preserve the source identifier, and write through a temporary file followed by an atomic replace only after validation passes.

- [ ] **Step 1: Write failing tests for explicit paths, provenance, and atomic output**

  Add tests that:
  - run stage functions against temporary JSON fixtures without network access;
  - prove the clean/fix/enrichment stages accept explicit input and output paths;
  - require every emitted record to contain a valid `sources` list with `kind`, an identifier or URL, and `retrievedAt`;
  - simulate a failed stage and assert that an existing output file keeps its original bytes;
  - reject a shorter valid candidate by default while preserving destination bytes, and permit reduction only with explicit `allow_shrink=True` / `--allow-shrink` on test catalogs;
  - reject input/output collisions with intermediate stage paths before any stage can write over them;
  - invoke the CLI from a temporary working directory and pass absolute project paths.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run: `python -m unittest research.tests.test_pipeline -v`

  Expected: FAIL because the existing scripts use hardcoded intermediate names and no orchestrator exists.

- [ ] **Step 3: Refactor the existing scripts into path-aware stages**

  Preserve current research behavior and CLI compatibility where practical, but move top-level work into callable functions. Resolve the repository root from the script location, not from `os.getcwd()`. Keep network fetching isolated behind functions that tests can replace. Do not copy Wikipedia text into catalog descriptions.

- [ ] **Step 4: Implement `run_pipeline()` and atomic output**

  The orchestrator must check path aliasing before stage writes, create intermediates under the supplied `work_dir`, run fetch, clean, fix, and optional Steam ID enrichment, normalize records, attach per-record Wikidata provenance, validate the candidate output with `require_sources=True`, compare against an existing destination to reject unapproved record-count reduction, and only then atomically replace `output_path`.

- [ ] **Step 5: Run the focused test and verify it passes**

  Run: `python -m unittest research.tests.test_pipeline -v`

  Expected: all pipeline tests PASS, including the failure-preserves-output test.

- [ ] **Step 6: Run a non-destructive pipeline smoke test on local data**

  Run the orchestrator in local-input or dry-run mode against a temporary copy of the current dataset and write to `.cache/phase0-pipeline/smoke-games.json`.

  Expected: exit `0`; the temporary output validates with `--require-sources`; `data/games.json` remains byte-for-byte unchanged.

### Task 3: Deterministic 21-Record Fixture

**Files:**
- Create: `research/select_fixture.py`
- Create: `research/tests/test_fixture_selection.py`
- Create: `data/fixtures/catalog-21.json`
- Create: `data/manifests/catalog-21.json`

**Interfaces:**
- Consumes: a validated catalog JSON path and a deterministic selector version.
- Produces: `select_fixture(records: Sequence[Mapping[str, Any]], size: int = 21, selector_version: str = "v1") -> tuple[list[dict[str, Any]], dict[str, Any]]`.
- CLI: `python research/select_fixture.py --input <path> --output data/fixtures/catalog-21.json --manifest data/manifests/catalog-21.json --size 21`.
- Fixture output must preserve full records, including `sources`, and must never create fake game data.
- Manifest must include the selector version, source dataset SHA-256, fixture record IDs in order, decade distribution, Steam ID distribution, and counts for missing/empty optional fields.

- [ ] **Step 1: Write failing tests for the selection contract**

  Add tests that:
   - return exactly 21 unique records;
  - cover every decade bucket represented by the current dataset, selecting at most three records per bucket;
  - preserve undersupplied buckets exactly as available, without duplicating or inventing records;
   - reject a requested size above the maximum capacity under the three-record-per-decade cap;
  - include both records with and without `steamAppId` when the input permits it;
  - include missing or empty optional metadata in the fixture when the input permits it;
  - produce identical IDs, order, and manifest statistics across two runs with the same input;
  - fail clearly when the input cannot satisfy the requested strata.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run: `python -m unittest research.tests.test_fixture_selection -v`

  Expected: FAIL because the selector and fixture files do not exist.

- [ ] **Step 3: Implement the deterministic selector**

  Use decade as the primary stratum and a stable ranking based on `slug`, `id`, Steam ID presence, theme presence, and optional-field coverage as the tie-break strategy. Select at most three records per decade. If a decade has fewer than three records, retain all available records. Compute capacity as the sum of `min(3, bucket_size)` and reject requests above that capacity. Never duplicate or invent a record. Do not use unseeded randomness. Record the selector version in the manifest so future changes are explicit.

- [ ] **Step 4: Generate the committed fixture and manifest**

  Run the selector against the validated catalog output. Write JSON with stable formatting and UTF-8 encoding. The manifest must explain why the fixture is representative without claiming statistical representativeness beyond its defined strata.

- [ ] **Step 5: Run the focused test and verify it passes**

  Run: `python -m unittest research.tests.test_fixture_selection -v`

  Expected: all fixture tests PASS and the generated files contain 21 real records with unique IDs and slugs; the current dataset's 1950s and 1960s shortages are represented honestly in the manifest and no decade exceeds three records.

### Task 4: Procedural Cover Asset Manifest

**Files:**
- Create: `research/build_asset_manifest.py`
- Create: `research/tests/test_asset_manifest.py`
- Create: `data/manifests/assets-catalog-21.json`

**Interfaces:**
- Consumes: `data/fixtures/catalog-21.json`.
- Produces: `build_asset_manifest(records: Sequence[Mapping[str, Any]], strategy: str = "procedural") -> dict[str, Any]`.
- CLI: `python research/build_asset_manifest.py --input data/fixtures/catalog-21.json --output data/manifests/assets-catalog-21.json`.
- Every fixture record must have one asset entry keyed by stable game ID or slug.
- Each entry must state `strategy: "procedural"`, `status: "planned"`, the source record ID, and a truthful alt-text input. It must not claim that an image file exists.

- [ ] **Step 1: Write failing tests for manifest coverage and honesty**

  Add tests that:
  - require one manifest entry per fixture record;
  - reject duplicate asset keys;
  - require procedural strategy and planned status;
  - reject references to non-existent generated image files;
  - preserve the game title and year as source data for later cover generation.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run: `python -m unittest research.tests.test_asset_manifest -v`

  Expected: FAIL because the manifest builder does not exist.

- [ ] **Step 3: Implement the manifest builder**

  Keep visual dimensions and final cover composition open for the later Design System phase. The manifest describes the asset strategy and dependency graph only. Do not download Steam artwork and do not generate final UI assets in Preflight.

- [ ] **Step 4: Generate the fixture asset manifest**

   Run: `python research/build_asset_manifest.py --input data/fixtures/catalog-21.json --output data/manifests/assets-catalog-21.json`

  Expected: exit `0`; every fixture record has exactly one procedural planned asset entry.

- [ ] **Step 5: Run the focused test and verify it passes**

  Run: `python -m unittest research.tests.test_asset_manifest -v`

  Expected: all asset manifest tests PASS.

### Task 5: Phase 0 Verification Report and Handoff Package

**Files:**
- Create: `research/report_phase0.py`
- Create: `research/tests/test_phase0_report.py`
- Create: `research/reports/phase-0-data-report.md`
- Modify: `PRD.md` only if the generated evidence reveals a factual mismatch that requires an approved PRD correction; do not edit it silently

**Interfaces:**
- Consumes: validator report, fixture, catalog manifest, asset manifest, and the current dataset hash.
- Produces: `build_phase0_report(...) -> str` and a Markdown report with current evidence, generated artifact hashes, field coverage, known limitations, and commands used.
- CLI: `python research/report_phase0.py --catalog data/games.json --fixture data/fixtures/catalog-21.json --catalog-manifest data/manifests/catalog-21.json --asset-manifest data/manifests/assets-catalog-21.json --output research/reports/phase-0-data-report.md`.

- [ ] **Step 1: Write failing tests for report contents**

  Add tests that require the report to include:
   - 21 fixture records and the source catalog hash;
  - validator status;
  - unique ID and slug counts;
  - provenance coverage;
  - asset strategy and planned status;
  - explicit statements that no UI, database, backend, GitHub repository, or deployment was created in Phase 0.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run: `python -m unittest research.tests.test_phase0_report -v`

  Expected: FAIL because the report builder does not exist.

- [ ] **Step 3: Implement the report builder**

  Generate facts from the artifacts rather than hardcoding counts. Include command provenance and mark any live-source limitation clearly. Do not present the report as approval for the next phase.

- [ ] **Step 4: Run the full Phase 0 verification suite**

  Run: `python -m unittest discover -s research/tests -p "test_*.py" -v`

  Expected: all tests PASS.

- [ ] **Step 5: Run the real artifact checks**

  Run:

  ```powershell
  python research/validate_dataset.py --input data/games.json --report .cache/phase0-current-dataset.md
   python research/validate_dataset.py --input data/fixtures/catalog-21.json --require-sources --report .cache/phase0-fixture.md
   python research/build_asset_manifest.py --input data/fixtures/catalog-21.json --output data/manifests/assets-catalog-21.json
   python research/report_phase0.py --catalog data/games.json --fixture data/fixtures/catalog-21.json --catalog-manifest data/manifests/catalog-21.json --asset-manifest data/manifests/assets-catalog-21.json --output research/reports/phase-0-data-report.md
  ```

  Expected: all commands exit `0`; the current full dataset is unchanged unless a separate approved pipeline regeneration was performed; fixture and manifests are internally consistent.

- [ ] **Step 6: Prepare the checkpoint, then stop**

  The checkpoint must contain:
  - demo commands and artifact paths;
  - `research/reports/phase-0-data-report.md`;
  - `git diff --stat` and a concise file-by-file diff summary;
  - test and validation output;
  - known limitations and any open decision;
  - explicit statement that Design System has not started;
  - recommendation about whether to offer a commit and tag.

  Do not create the GitHub repository, push, log in to Netlify, deploy, or start Design System until the user reviews this checkpoint and gives approval.

## Out of Scope for This Plan

- Design System canvas and Pen work. This is performed directly in the main session after Phase 0 approval, without a subagent.
- Front End implementation.
- Database and Backend. Their need is evaluated only after Front End is stable through the agreed evidence gate.
- GitHub repository creation. The approved later action is a new public repository named `gamein`, created after Preflight approval.
- Netlify login or deployment. The approved later target is Netlify with a free subdomain, manual deploy, and Rp0 hard limit. Current provider terms must be verified before real deployment.
- Security scan. It remains a separate approval-gated decision before public production release.

## Plan Self-Review

- **Spec coverage:** Phase 0 requirements from the PRD are mapped to Tasks 1 through 5: data contract, validator, reproducible pipeline, provenance, 21-record fixture, procedural asset manifest, and verification report.
- **Step scan:** Each task has a failing test, implementation boundary, focused verification, and a final artifact check. No task assumes UI, database, or backend code.
- **Type consistency:** `normalize_record`, `validate_record`, `validate_catalog`, `run_pipeline`, `select_fixture`, `build_asset_manifest`, and `build_phase0_report` are named once and used consistently.
- **Review focus:** missing arrays, duplicates, deterministic selection, provenance validity, different working directories, and atomic failure behavior each have an owning task and test.
- **Proportion:** The plan is limited to the data foundation needed before Design System and does not prescribe the later UI or hosting implementation.
