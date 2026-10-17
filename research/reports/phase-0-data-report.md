# Phase 0 Preflight Data Foundation Report

Generated at: `2026-10-17T13:36:25.633633+00:00`

## Status

- Full catalog: **PASS** (1496 records)
- Fixture: **PASS** (21 records)
- Validator status: **PASS**.
- Validator report artifact status: **PASS**.
- Catalog Unique IDs: **1496** (1496 unique IDs)
- Catalog Unique slugs: **1496** (1496 unique slugs)
- The catalog contains **1496 unique IDs** and **1496 unique slugs**.
- Provenance coverage: **21 records with valid provenance out of 21**
- Validator report artifact: **provided**.

## Fixture evidence

- Fixture contains **21 fixture records**.
- Selector version: `v1`.
- Source catalog SHA-256 from manifest: `cc823b012031f3d2114f31c2d7c8797af65234b2f033037d721e057032b48331`.
- Source catalog SHA-256 on disk: `cc823b012031f3d2114f31c2d7c8797af65234b2f033037d721e057032b48331`.
- Source hash match: **YES**.
- Fixture IDs in manifest: **21**.
- Decade distribution: `{"1950": 2, "1960": 1, "1970": 3, "1980": 3, "1990": 3, "2000": 3, "2010": 3, "2020": 3}`.
- The fixture uses deterministic decade selection with capacity `sum(min(3, bucket_size))`. Every bucket contributes at most three records; undersupplied buckets retain all available records. No record is duplicated or invented, and the fixture is not claimed to be statistically representative.

## Field coverage

| Field | Present | Missing | Empty |
|---|---:|---:|---:|
| `genres` | 21 | 0 | 6 |
| `themes` | 21 | 0 | 15 |
| `developers` | 21 | 0 | 10 |
| `publishers` | 21 | 0 | 10 |
| `platforms` | 21 | 0 | 1 |
| `series` | 21 | 0 | 15 |
| `steamAppId` | 9 | 12 | 0 |

## Asset plan

- Strategy: **procedural**.
- Status: **planned**.
- Planned procedural assets: **21 / 21**.
- No generated image file is claimed by the manifest; cover composition and dimensions remain open for Design System.

## Artifact hashes

| Artifact | SHA-256 |
|---|---|
| `catalog` | `cc823b012031f3d2114f31c2d7c8797af65234b2f033037d721e057032b48331` |
| `fixture` | `f349057ecd3e68e6ab22b67c30536128fc2780650c02a945ca9e82ebda902b41` |
| `catalogManifest` | `973db99ab2c3334b601f5384a5a79b51ace4c46621948899ed04193928d9be2d` |
| `assetManifest` | `fd1a60c83ad48bb2a70a3bbda06014399b274887ac97078f73435efd7c6afd3e` |
| `validatorReport` | `c670fbf49a765b099d4559b95401f5fc4d512fc1ebe58f8e48ff01d67c3fe264` |

## Independent immutability verification

- Source hash before complete artifact checks: `cc823b012031f3d2114f31c2d7c8797af65234b2f033037d721e057032b48331`.
- Source hash after complete artifact checks: `cc823b012031f3d2114f31c2d7c8797af65234b2f033037d721e057032b48331`.
- `data/games.json` unchanged: **YES**.
- All verification commands passed: **YES**.
- Command evidence:
  - `C:\Users\LENOVO\AppData\Local\Programs\Python\Python312\python.exe research/validate_dataset.py --input "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\games.json" --report "D:\Progamming\Project dan SourceCode\WEBB\gamein\.cache\phase0-verification\run-9e6fc7a91add423b95dba8a323e1ae62\catalog-validation.md"` -> exit `0`
  - `C:\Users\LENOVO\AppData\Local\Programs\Python\Python312\python.exe research/validate_dataset.py --input "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\fixtures\catalog-21.json" --require-sources --report "D:\Progamming\Project dan SourceCode\WEBB\gamein\.cache\phase0-verification\run-9e6fc7a91add423b95dba8a323e1ae62\fixture-validation.md"` -> exit `0`
  - `C:\Users\LENOVO\AppData\Local\Programs\Python\Python312\python.exe research/build_asset_manifest.py --input "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\fixtures\catalog-21.json" --output "D:\Progamming\Project dan SourceCode\WEBB\gamein\.cache\phase0-verification\run-9e6fc7a91add423b95dba8a323e1ae62\assets.json"` -> exit `0`
  - `C:\Users\LENOVO\AppData\Local\Programs\Python\Python312\python.exe research/report_phase0.py --catalog "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\games.json" --fixture "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\fixtures\catalog-21.json" --catalog-manifest "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\manifests\catalog-21.json" --asset-manifest "D:\Progamming\Project dan SourceCode\WEBB\gamein\data\manifests\assets-catalog-21.json" --validator-report "D:\Progamming\Project dan SourceCode\WEBB\gamein\.cache\phase0-verification\run-9e6fc7a91add423b95dba8a323e1ae62\catalog-validation.md" --output "D:\Progamming\Project dan SourceCode\WEBB\gamein\.cache\phase0-verification\run-9e6fc7a91add423b95dba8a323e1ae62\phase-0-data-report.md"` -> exit `0`

## Commands used

- `python -m unittest discover -s research/tests -p "test_*.py" -v`
- `python -m compileall -q research`
- `python research/run_pipeline.py --count 1496 --input data/games.json --output .cache/phase0-pipeline/smoke-games.json --work-dir .cache/phase0-pipeline/work --skip-steam`
- `python research/select_fixture.py --input .cache/phase0-pipeline/smoke-games.json --source-dataset data/games.json --output data/fixtures/catalog-21.json --manifest data/manifests/catalog-21.json --size 21`
- `python research/validate_dataset.py --input data/games.json --report .cache/phase0-current-dataset.md`
- `python research/validate_dataset.py --input data/fixtures/catalog-21.json --require-sources --report .cache/phase0-fixture.md`
- `python research/build_asset_manifest.py --input data/fixtures/catalog-21.json --output data/manifests/assets-catalog-21.json`
- `python research/report_phase0.py --catalog data/games.json --fixture data/fixtures/catalog-21.json --catalog-manifest data/manifests/catalog-21.json --asset-manifest data/manifests/assets-catalog-21.json --output research/reports/phase-0-data-report.md`
- `python research/verify_phase0.py --evidence-output research/reports/phase-0-verification-evidence.json`

## Known limitations and concerns

- The existing full catalog has no `sources` field; provenance is attached to the Phase 0 pipeline candidate and fixture without rewriting `data/games.json`.
- Wikidata metadata may be incomplete or inaccurate because it is community-maintained; this phase does not perform field-level provenance or editorial fact review.
- Live Wikidata fetching is isolated behind the fetch stage and was not required for the offline test suite.
- Procedural cover assets are planned only; no image generation or rights decision was made.
- The current source has only 2 records in the 1950s and 1 in the 1960s; capacity is therefore 21 under the maximum-three-per-decade contract, and those shortages are preserved exactly.

## Phase boundary

Phase 0 created **No UI**, **No database**, **No backend**, **No GitHub repository**, and **No deployment**. The Design System has not started. This report is evidence for review, not approval to begin the next phase.
