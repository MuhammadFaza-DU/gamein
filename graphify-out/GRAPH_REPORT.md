# Graph Report - gamein  (2026-10-20)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1030 nodes · 2231 edges · 53 communities (38 shown, 13 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 53 edges (avg confidence: 0.74)
- Token cost: 5,122 input · 1,123 output

## Graph Freshness
- Built from commit: `80eff922`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Catalog Data Cleaning
- JSON IO Utilities
- Site Layout Components
- Catalog Validation Contract
- Astro Build Configuration
- Architecture Decision Records
- Project Workflow Phases
- Pagination Utilities
- Genre Correction Pipeline
- Catalog Filtering Logic
- UI Component Library
- Collection Browsing Dimensions
- Snake Game Logic
- Summary Guard Tests
- Fixture Export Tests
- Deterministic Fixture Selection
- Thumbnail Fetching Pipeline
- Game Card Rendering
- Wikipedia Enrichment Script
- Record Enrichment Tests
- Breakout Game Config
- Asset Manifest Builder
- Source Provenance Tracking
- Breakout Game Mechanics
- Summary Quality Tests
- Phase 0 Verification
- Arcade UI Components
- Filter URL Parsing
- Sidebar Navigation
- Game Engine Loop
- Localization Dictionaries
- Summary Text Trimming
- Memory Card Game
- Early Game History
- Game Controller Interface
- Branding and Mascot
- Enrichment Quality Gates
- TypeScript Config
- Data Readiness Plans
- Description Source Probe
- Wikipedia Feasibility Probe
- Classic Game Screenshots
- Chip Component Styling
- Content Collection Config
- Catalog Index Page
- Graphify Ingest Provider
- Build-Time Fixes Plan
- PlayStation Home Logo
- SuperTux Title Art
- Tamagotchi Device Photo
- Galaga Shooter History

## God Nodes (most connected - your core abstractions)
1. `enrich_records()` - 32 edges
2. `RunTests` - 30 edges
3. `t()` - 28 edges
4. `getGames()` - 27 edges
5. `summary_is_trustworthy()` - 26 edges
6. `run()` - 24 edges
7. `validate_catalog()` - 24 edges
8. `run_pipeline()` - 23 edges
9. `project_scratch()` - 23 edges
10. `apply_corrections()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Snake game screenshot (C64-style, green border, red blocks, score display)` --semantically_similar_to--> `Minesweeper: logika kecil di atas grid`  [AMBIGUOUS] [semantically similar]
  src/assets/games/snake.png → src/content/baca/minesweeper.md
- `Cover image: Alien Swarm` --conceptually_related_to--> `GameIn Catalog v1 Dataset (1,496 records)`  [INFERRED]
  src/assets/games/alien-swarm.jpg → research/reports/data-readiness-gate.md
- `Cover image: Assassin's Creed` --conceptually_related_to--> `GameIn Catalog v1 Dataset (1,496 records)`  [INFERRED]
  src/assets/games/assassins-creed.jpg → research/reports/data-readiness-gate.md
- `Cover image: Caesar III logo` --conceptually_related_to--> `GameIn Catalog v1 Dataset (1,496 records)`  [INFERRED]
  src/assets/games/caesar-iii.jpg → research/reports/data-readiness-gate.md
- `Cover image: Crusader Kings III` --conceptually_related_to--> `GameIn Catalog v1 Dataset (1,496 records)`  [INFERRED]
  src/assets/games/crusader-kings-iii.jpg → research/reports/data-readiness-gate.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Rantai Gate Data dan Build-time** — checkpoint_evidence_gate, checkpoint_fase_a, checkpoint_data_readiness, checkpoint_integrasi_10a [EXTRACTED 0.85]
- **Static build performance and duplication findings** — gamein_static_first, gamein_search_index_duplication, gamein_mascot_svg_duplication, gamein_pagination [EXTRACTED 0.85]
- **Dari Canvas ke Kode Front End** — design_pen_canvas, design_contract, design_tokens, checkpoint_frontend [EXTRACTED 0.90]
- **Catalog v1 data readiness evidence chain** — research_probe_report, research_sources_report, research_reports_data_readiness_gate, research_reports_evidence_gate_database_backend, research_reports_phase_0_data_report, gamein_catalog_1496 [EXTRACTED 0.90]
- **Game catalog image assets** — src_assets_games_playstation_home_playstation_home, src_assets_games_snake_snake, src_assets_games_supertux_supertux, src_assets_games_tamagotchi_tamagotchi, src_assets_games_wordle_wordle [EXTRACTED 0.90]
- **Description source licensing and attribution set** — wikidata_cc0, wikipedia_cc_by_sa, steam_appdetails, gamein_provenance_sources [EXTRACTED 0.90]
- **Tiga Pilar Produk GameIn** — prd_gamein, prd_pilar_jelajah, prd_pilar_main, prd_pilar_baca [EXTRACTED 0.95]
- **Pioneering early video games (pre-1980 lineage)** — src_content_baca_tennis_for_two_tennis_for_two, src_content_baca_spacewar_spacewar, src_content_baca_colossal_cave_adventure_colossal_cave_adventure [INFERRED 0.80]

## Communities (53 total, 13 thin omitted)

### Community 0 - "Catalog Data Cleaning"
Cohesion: 0.05
Nodes (63): _classify(), _classify_or_preserve(), clean_catalog(), clean_games(), _load(), main(), Any, Path (+55 more)

### Community 1 - "JSON IO Utilities"
Cohesion: 0.05
Nodes (44): main(), Copy enrichment output into the MVP fixture without hand-editing JSON. The…, Any, Path, Small JSON helpers shared by the research pipeline. Two problems are solved…, Read UTF-8 JSON, tolerating a byte-order mark., Write JSON so that readers never observe a partial file., read_json() (+36 more)

### Community 2 - "Site Layout Components"
Cohesion: 0.09
Nodes (21): browseActive, items, markup, dicts, otherLang(), t(), alternateEn, alternateId (+13 more)

### Community 3 - "Catalog Validation Contract"
Cohesion: 0.09
Nodes (34): _field_counts(), _is_iso_date(), normalize_record(), Any, Data contract and validation helpers for the game catalog. The contract…, Return human-readable contract errors for one record., Validate a catalog without modifying the input sequence., The stable summary returned by :func:`validate_catalog`. (+26 more)

### Community 4 - "Astro Build Configuration"
Cohesion: 0.05
Nodes (41): Perbaikan Canonical + Sitemap/Robots, Deploy Cloudflare Pages Live, dependencies, astro, astro-icon, @astrojs/check, @fontsource-variable/bricolage-grotesque, @fontsource-variable/hanken-grotesk (+33 more)

### Community 5 - "Architecture Decision Records"
Cohesion: 0.08
Nodes (40): Backend / database runtime as non-goal, Canonical genre taxonomy (20 genres), GameIn Catalog v1 Dataset (1,496 records), Inline mascot SVG duplicated per page (175.5 MiB), Catalog card render cap (pagination / load-more), Per-record provenance field `sources`, Search index embedded in every page (396 MiB duplicate), Static-first architecture decision (+32 more)

### Community 6 - "Project Workflow Phases"
Cohesion: 0.07
Nodes (41): Aturan Pembaruan CHECKPOINT.md, Batas Biaya Rp0 Mutlak, AGENTS.md Aturan Project gamein, Aturan Subagent + Reviewer Read-only, Workflow v1 Fase Bertahap, Data Readiness Gate, Design System di Canvas, Evidence Gate Database dan Backend (+33 more)

### Community 7 - "Pagination Utilities"
Cohesion: 0.07
Nodes (27): vitest, yaml, SummaryBundle, SummaryLang, SummaryMap, clampPage(), escapeHtml(), fill() (+19 more)

### Community 8 - "Genre Correction Pipeline"
Cohesion: 0.11
Nodes (19): apply_corrections(), _description_years(), load_corrections(), main(), Any, Path, Apply curated genre and year corrections on top of the frozen baseline.…, Return (corrected records, stats); the input list is never mutated. (+11 more)

### Community 9 - "Catalog Filtering Logic"
Cohesion: 0.10
Nodes (29): markup, ARRAY_FIELDS, computeFacets(), countValues(), DetailField, DetailFieldKey, explainNoResults(), filterGames() (+21 more)

### Community 10 - "UI Component Library"
Cohesion: 0.12
Nodes (13): markup, string, string, localeTag(), getGameBySlug(), SourceRef, formatDate(), formatNumber() (+5 more)

### Community 11 - "Collection Browsing Dimensions"
Cohesion: 0.15
Nodes (23): Lang, getGames(), sortGames(), CollectionValue, collectionValues(), Dimension, DIMENSIONS, gamesForValue() (+15 more)

### Community 12 - "Snake Game Logic"
Cohesion: 0.14
Nodes (23): onKeyDown(), GamePalette, isEditableTarget(), readPalette(), watchTheme(), Cell, createSnake(), draw() (+15 more)

### Community 13 - "Summary Guard Tests"
Cohesion: 0.14
Nodes (5): True when the extract plausibly describes this game. Matching only the record…, summary_is_trustworthy(), Regressions for reviewer finding H-3 (substring matching)., SummaryGuardRegressionTests, SummaryGuardTests

### Community 14 - "Fixture Export Tests"
Cohesion: 0.21
Nodes (9): _clean_summary(), export_fixture(), Any, Return a fixture-safe copy of one language bundle, or raise., Return the fixture with summaries and sources copied from `enriched`., bundle(), dataset_record(), ExportFixtureTests (+1 more)

### Community 15 - "Deterministic Fixture Selection"
Cohesion: 0.18
Nodes (16): _canonical_hash(), _choose_bucket(), _coverage(), _decade(), _load(), main(), Any, Path (+8 more)

### Community 16 - "Thumbnail Fetching Pipeline"
Cohesion: 0.17
Nodes (22): Thumbnail Seluruh Katalog, ddg_image(), from_steam(), from_url(), from_wikipedia(), http_get(), main(), _names_match() (+14 more)

### Community 17 - "Game Card Rendering"
Cohesion: 0.16
Nodes (15): astro, CARD_IMAGE_WIDTH, cardImage(), BAR_HEIGHTS, CardGame, CardImage, escapeHtml(), GameCardInput (+7 more)

### Community 18 - "Wikipedia Enrichment Script"
Cohesion: 0.13
Nodes (20): fetch_sitelinks(), fetch_summaries(), _has_game_word(), _http_get_json(), _match_ratio(), _normalize(), _page_entry(), Any (+12 more)

### Community 19 - "Record Enrichment Tests"
Cohesion: 0.21
Nodes (6): enrich_records(), Attach per-language ``summaries`` and honest ``sources`` to every record. Every…, EnrichTests, NameFallbackTests, Reviewer recommendation 9: fall back to the record name. Wikidata's sitelink…, summary()

### Community 20 - "Breakout Game Config"
Cohesion: 0.14
Nodes (18): BREAKOUT_BASE_SPEED, BREAKOUT_BRICK_COLS, BREAKOUT_BRICK_ROWS, BREAKOUT_LEVELS, BREAKOUT_LIVES, breakoutBrickPoints(), breakoutClearBonus(), BreakoutOptions (+10 more)

### Community 21 - "Asset Manifest Builder"
Cohesion: 0.24
Nodes (10): _asset_key(), build_asset_manifest(), _load(), main(), Any, Path, Build the Phase 0 procedural cover asset plan., Describe one planned, non-existent cover asset per fixture record. (+2 more)

### Community 22 - "Source Provenance Tracking"
Cohesion: 0.21
Nodes (10): attach_sources(), Any, Provenance entries that never claim a retrieval that did not happen. The…, Provenance for a Wikidata entity used as the metadata backbone., Provenance for a Wikipedia article whose text is quoted verbatim., Return a copy of `record` carrying exactly `sources`. The input record and the…, wikidata_source(), wikipedia_source() (+2 more)

### Community 23 - "Breakout Game Mechanics"
Cohesion: 0.21
Nodes (15): breakoutBallSpeed(), createBreakout(), advanceBall(), attachBall(), buildBricks(), draw(), launchBall(), movePaddle() (+7 more)

### Community 24 - "Summary Quality Tests"
Cohesion: 0.22
Nodes (4): True when a lead section is complete prose fit to quote. Two failure modes are…, summary_looks_publishable(), PublishableTests, Guard kualitas ringkasan: lead terpotong dan vandalisme harus ditolak.…

### Community 25 - "Phase 0 Verification"
Cohesion: 0.25
Nodes (12): Phase0VerificationTests, main(), _project_path(), _project_scratch_root(), Any, Path, Run the complete offline Phase 0 artifact check with hash evidence., Return a verifier scratch root that is always inside the project. (+4 more)

### Community 26 - "Arcade UI Components"
Cohesion: 0.13
Nodes (5): keys, isLink, variants, formatTime(), onTime()

### Community 27 - "Filter URL Parsing"
Cohesion: 0.23
Nodes (10): FilterState, FILTER_KEYS, intOrUndefined(), parseFilter(), parseSort(), recoverFilter(), RecoverResult, serializeFilter() (+2 more)

### Community 28 - "Sidebar Navigation"
Cohesion: 0.18
Nodes (6): facets, items, browseItems, facets, pillarItems, NavKey

### Community 29 - "Game Engine Loop"
Cohesion: 0.21
Nodes (8): announce(), FALLBACK_PALETTE, LoopHandle, readStoredBest(), safeStorageGet(), safeStorageSet(), saveBest(), onStatus()

### Community 30 - "Localization Dictionaries"
Cohesion: 0.26
Nodes (9): en, Dict, id, dict(), LANGS, AnyRecord, collect(), t2() (+1 more)

### Community 31 - "Summary Text Trimming"
Cohesion: 0.29
Nodes (5): Collapse whitespace and cap the text, reporting whether it was cut. The flag is…, _trim_summary(), _trim_summary_with_flag(), Tests for the Wikipedia enrichment stage. `summaries` is keyed by language…, TrimTests

### Community 32 - "Memory Card Game"
Cohesion: 0.38
Nodes (10): createLoop(), createMemory(), clearTimers(), emitStats(), flip(), resetState(), setCardState(), setStatus() (+2 more)

### Community 33 - "Early Game History"
Cohesion: 0.25
Nodes (8): Spacewar! running on a PDP-1 CRT display (photo), Tennis for Two on a DuMont cathode-ray oscillograph (photo), Colossal Cave Adventure dan awal fiksi interaktif, Fiksi Interaktif, NetHack: roguelike yang tidak pernah selesai dikembangkan, Roguelike, Spacewar! di PDP-1: permainan yang menyebar antar kampus, Tennis for Two: tenis osiloskop dari Brookhaven

### Community 35 - "Branding and Mascot"
Cohesion: 0.40
Nodes (6): Neon Lime Gamer Mascot (icon.svg), GameIn mascot head logo (logo.png), Kai — GameIn Mascot Head (mascot-head.svg), Phase 0 Preflight Data Foundation Implementation Plan, Front End Build (Catalog MVP, 21-record fixture) Implementation Plan, Site Favicon (public/favicon.svg)

### Community 37 - "TypeScript Config"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, exclude, extends, include

### Community 38 - "Data Readiness Plans"
Cohesion: 0.67
Nodes (3): Fase B — Data Readiness Gate Plan, Integrasi 10a — Wikipedia Summary, CC BY-SA Attribution, Theme Dimension Removal, Reviewer Fixes — Data Readiness Gate (Fase B)

### Community 41 - "Classic Game Screenshots"
Cohesion: 0.67
Nodes (3): Snake game screenshot (C64-style, green border, red blocks, score display), Wordle gameplay screenshot (letter grid, green/yellow/gray tiles), Minesweeper: logika kecil di atas grid

## Ambiguous Edges - Review These
- `Minesweeper: logika kecil di atas grid` → `Snake game screenshot (C64-style, green border, red blocks, score display)`  [AMBIGUOUS]
  src/assets/games/snake.png · relation: semantically_similar_to

## Knowledge Gaps
- **154 isolated node(s):** `CollectionValue`, `Cell`, `CardGame`, `GameCardInput`, `CoverVariant` (+149 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 299 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Minesweeper: logika kecil di atas grid` and `Snake game screenshot (C64-style, green border, red blocks, score display)`?**
  _Edge tagged AMBIGUOUS (relation: semantically_similar_to) - confidence is low._
- **Why does `validate_catalog()` connect `Catalog Validation Contract` to `Catalog Data Cleaning`, `JSON IO Utilities`, `Deterministic Fixture Selection`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Why does `vitest` connect `Pagination Utilities` to `Site Layout Components`, `Astro Build Configuration`, `Catalog Filtering Logic`, `UI Component Library`, `Collection Browsing Dimensions`, `Game Card Rendering`, `Breakout Game Config`, `Filter URL Parsing`, `Localization Dictionaries`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `run()` connect `JSON IO Utilities` to `Record Enrichment Tests`, `Catalog Validation Contract`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `CollectionValue`, `Cell`, `CardGame` to the rest of the system?**
  _154 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Catalog Data Cleaning` be split into smaller, more focused modules?**
  _Cohesion score 0.052795031055900624 - nodes in this community are weakly interconnected._
- **Should `JSON IO Utilities` be split into smaller, more focused modules?**
  _Cohesion score 0.05389876880984952 - nodes in this community are weakly interconnected._