# Graph Report - gamein  (2026-10-18)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 585 nodes · 1247 edges · 56 communities (29 shown, 24 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.87)
- Token cost: 4,052 input · 407 output

## Graph Freshness
- Built from commit: `b7c97571`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Astro Site Components
- Steam ID Enrichment
- Catalog Validation
- Game Content Components
- Fixture Selection
- Catalog Facets & Filters
- Collection Browsing
- Game Modes & Constants
- Breakout Gameplay
- Asset Manifest Builder
- Project Configuration
- Wikidata Catalog Cleaning
- Phase 0 Verification
- Filter URL Parsing
- Game Engine Utilities
- Game Cards & Thumbnails
- Snake Game Logic
- Brand & Product Docs
- Breakout Rendering
- Phase 0 Planning Docs
- Runtime Dependencies
- Wikidata Fetching
- Procedural Covers
- Memory Game Logic
- Design Token Tests
- Content Fixture Tests
- Game Controller Lifecycle
- NPM Scripts
- TypeScript Config
- Dev Tooling
- Source Coverage Probing
- Wikipedia Description Probe
- Baca Content Collections
- NetHack Screenshot
- Spacewar! Photo
- Tennis for Two Photo
- Sources Coverage Report
- Assassin's Creed Cover
- Caesar III Logo
- Crusader Kings III Art
- FlightGear Screenshot
- GeoGuessr Logo
- Mobile Legends Logo
- Naraka Promo Art
- OXO Simulator Screenshot
- PlayStation Home Logo
- Snake Gameplay Screenshot
- SuperTux Banner
- Tamagotchi Device Photo
- Wordle Gameplay Screenshot
- Colossal Cave Adventure
- Galaga
- Minesweeper

## God Nodes (most connected - your core abstractions)
1. `t()` - 27 edges
2. `run_pipeline()` - 23 edges
3. `project_scratch()` - 23 edges
4. `validate_catalog()` - 22 edges
5. `navHref()` - 17 edges
6. `getGames()` - 17 edges
7. `createBreakout()` - 17 edges
8. `createSnake()` - 16 edges
9. `select_fixture()` - 15 edges
10. `build_phase0_report()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Front End Build Plan (Catalog MVP)` --references--> `GameIn Mascot Head Favicon`  [EXTRACTED]
  docs/superpowers/plans/2026-10-18-frontend-build.md → public/favicon.svg
- `Front End Build Plan (Catalog MVP)` --references--> `Alien Swarm Cover Image`  [EXTRACTED]
  docs/superpowers/plans/2026-10-18-frontend-build.md → src/assets/games/alien-swarm.jpg
- `Front End Build Plan (Catalog MVP)` --references--> `Asteroids Arcade Cabinet Poster`  [EXTRACTED]
  docs/superpowers/plans/2026-10-18-frontend-build.md → src/assets/games/asteroids.jpg
- `Front End Build Plan (Catalog MVP)` --references--> `Colossal Cave Adventure Terminal Screenshot`  [EXTRACTED]
  docs/superpowers/plans/2026-10-18-frontend-build.md → src/assets/games/colossal-cave-adventure.png
- `Front End Build Plan (Catalog MVP)` --references--> `Galaga Arcade Title Graphic`  [EXTRACTED]
  docs/superpowers/plans/2026-10-18-frontend-build.md → src/assets/games/galaga.jpg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Kai Mascot Brand Identity** — concept_kai_mascot, design_brand_prompts_md, design_brand_mascot_head_svg, design_brand_logo_png [EXTRACTED 0.95]
- **Three Pillars Ecosystem** — prd_md, design_md, checkpoint_md, concept_three_pillars [EXTRACTED 0.95]
- **Catalog Fixture 21 Thumbnail Assets** — src_assets_games_alien_swarm_jpg, src_assets_games_assassins_creed_jpg, src_assets_games_asteroids_jpg, src_assets_games_caesar_iii_jpg, src_assets_games_colossal_cave_adventure_png, src_assets_games_crusader_kings_iii_jpg, src_assets_games_flightgear_jpg, src_assets_games_galaga_jpg, src_assets_games_geoguessr_png, src_assets_games_minesweeper_png, src_assets_games_mobile_legends_png [EXTRACTED 1.00]

## Communities (56 total, 24 thin omitted)

### Community 0 - "Astro Site Components"
Cohesion: 0.06
Nodes (29): ../../assets/brand/mascot-head.svg?raw, cleaned, browseActive, items, keys, isLink, variants, string (+21 more)

### Community 1 - "Steam ID Enrichment"
Cohesion: 0.08
Nodes (39): enrich_catalog(), enrich_games(), fetch_steam_ids(), _load(), main(), Any, Path, Enrich catalog records with Steam App IDs from Wikidata property P1733. (+31 more)

### Community 2 - "Catalog Validation"
Cohesion: 0.08
Nodes (35): _field_counts(), _is_iso_date(), normalize_record(), Any, Data contract and validation helpers for the game catalog. The contract…, Return human-readable contract errors for one record., Validate a catalog without modifying the input sequence., The stable summary returned by :func:`validate_catalog`. (+27 more)

### Community 3 - "Game Content Components"
Cohesion: 0.14
Nodes (10): string, classes, countClasses, localeTag(), getGameBySlug(), getGames(), formatDate(), formatNumber() (+2 more)

### Community 4 - "Fixture Selection"
Cohesion: 0.18
Nodes (16): _canonical_hash(), _choose_bucket(), _coverage(), _decade(), _load(), main(), Any, Path (+8 more)

### Community 5 - "Catalog Facets & Filters"
Cohesion: 0.14
Nodes (21): computeFacets(), countValues(), DecadeFacet, decadeOf(), DetailField, DetailFieldKey, EMPTY_FILTER, ERA_DECADES (+13 more)

### Community 6 - "Collection Browsing"
Cohesion: 0.19
Nodes (16): decadeLabel(), gamesLabel(), sortGames(), CollectionValue, collectionValues(), Dimension, DIMENSIONS, gamesForValue() (+8 more)

### Community 7 - "Game Modes & Constants"
Cohesion: 0.15
Nodes (17): BREAKOUT_LEVELS, BREAKOUT_LIVES, BreakoutOptions, createLoop(), GameHooks, GameStatus, MEMORY_MOVE_DELAY, MEMORY_PAIRS (+9 more)

### Community 8 - "Breakout Gameplay"
Cohesion: 0.18
Nodes (16): breakoutBallSpeed(), breakoutBrickPoints(), breakoutClearBonus(), createBreakout(), advanceBall(), attachBall(), buildBricks(), launchBall() (+8 more)

### Community 9 - "Asset Manifest Builder"
Cohesion: 0.24
Nodes (10): _asset_key(), build_asset_manifest(), _load(), main(), Any, Path, Build the Phase 0 procedural cover asset plan., Describe one planned, non-existent cover asset per fixture record. (+2 more)

### Community 10 - "Project Configuration"
Cohesion: 0.14
Nodes (13): name, private, type, version, astro-icon, @astrojs/check, @fontsource-variable/bricolage-grotesque, @fontsource-variable/hanken-grotesk (+5 more)

### Community 11 - "Wikidata Catalog Cleaning"
Cohesion: 0.29
Nodes (13): _classify(), _classify_or_preserve(), clean_catalog(), clean_games(), _load(), main(), Any, Path (+5 more)

### Community 12 - "Phase 0 Verification"
Cohesion: 0.25
Nodes (12): Phase0VerificationTests, main(), _project_path(), _project_scratch_root(), Any, Path, Run the complete offline Phase 0 artifact check with hash evidence., Return a verifier scratch root that is always inside the project. (+4 more)

### Community 13 - "Filter URL Parsing"
Cohesion: 0.21
Nodes (11): Facets, FilterState, FILTER_KEYS, intOrUndefined(), parseFilter(), parseSort(), recoverFilter(), RecoverResult (+3 more)

### Community 14 - "Game Engine Utilities"
Cohesion: 0.18
Nodes (10): announce(), FALLBACK_PALETTE, formatTime(), GamePalette, LoopHandle, readStoredBest(), safeStorageGet(), safeStorageSet() (+2 more)

### Community 15 - "Game Cards & Thumbnails"
Cohesion: 0.23
Nodes (8): astro, thumb, Game, ManifestRecord, manifestSources, thumbnailFor(), thumbnails, ThumbSource

### Community 16 - "Snake Game Logic"
Cohesion: 0.31
Nodes (12): createSnake(), draw(), emitStats(), isOpposite(), onKeyDown(), onTouchEnd(), randomFood(), resetState() (+4 more)

### Community 17 - "Brand & Product Docs"
Cohesion: 0.21
Nodes (3): Mascot Kai, Three Pillars (Jelajah, Main, Baca), GameIn Mascot Head Logo

### Community 18 - "Breakout Rendering"
Cohesion: 0.18
Nodes (11): BREAKOUT_BASE_SPEED, BREAKOUT_BRICK_COLS, BREAKOUT_BRICK_ROWS, Brick, draw(), onKeyDown(), drawRoundedRect(), ROW_ALPHA (+3 more)

### Community 19 - "Phase 0 Planning Docs"
Cohesion: 0.20
Nodes (11): Phase 0 Preflight Implementation Plan, Front End Build Plan (Catalog MVP), GameIn Mascot Head Favicon, Probe Report: Wikipedia Descriptions, Phase 0 Preflight Data Report, Mascot Head Brand Asset (Kai), Alien Swarm Cover Image, Asteroids Arcade Cabinet Poster (+3 more)

### Community 20 - "Runtime Dependencies"
Cohesion: 0.18
Nodes (11): dependencies, astro, astro-icon, @astrojs/check, @fontsource-variable/bricolage-grotesque, @fontsource-variable/hanken-grotesk, @iconify-json/lucide, tailwindcss (+3 more)

### Community 21 - "Wikidata Fetching"
Cohesion: 0.33
Nodes (10): fetch_games(), main(), Any, Path, qid(), Fetch a catalog of real video games from Wikidata (license: CC0). The public…, Fetch and write raw Wikidata records to an explicit path., rows() (+2 more)

### Community 22 - "Procedural Covers"
Cohesion: 0.28
Nodes (6): bars, era, signal, variant, CoverVariant, variantFor()

### Community 23 - "Memory Game Logic"
Cohesion: 0.44
Nodes (9): createMemory(), clearTimers(), emitStats(), flip(), resetState(), setCardState(), setStatus(), shuffle() (+1 more)

### Community 24 - "Design Token Tests"
Cohesion: 0.25
Nodes (5): DesignFrontmatter, designMd, fm, tokensCss, typographyCss

### Community 25 - "Content Fixture Tests"
Cohesion: 0.29
Nodes (6): vitest, yaml, BacaFrontmatter, dir, files, fixtureSlugs

### Community 27 - "NPM Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, check, dev, preview, test

### Community 28 - "TypeScript Config"
Cohesion: 0.40
Nodes (4): astro/tsconfigs/strict, exclude, extends, include

### Community 29 - "Dev Tooling"
Cohesion: 0.67
Nodes (3): devDependencies, @types/node, vitest

## Knowledge Gaps
- **123 isolated node(s):** `AnyRecord`, `ManifestRecord`, `ThumbSource`, `Brick`, `CoverVariant` (+118 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 200 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Content Fixture Tests` to `Astro Site Components`, `Catalog Facets & Filters`, `Game Modes & Constants`, `Project Configuration`, `Filter URL Parsing`, `Procedural Covers`, `Design Token Tests`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Why does `validate_catalog()` connect `Catalog Validation` to `Steam ID Enrichment`, `Fixture Selection`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `t()` connect `Astro Site Components` to `Game Content Components`, `Collection Browsing`, `Game Cards & Thumbnails`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `AnyRecord`, `ManifestRecord`, `ThumbSource` to the rest of the system?**
  _123 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Astro Site Components` be split into smaller, more focused modules?**
  _Cohesion score 0.06378378378378378 - nodes in this community are weakly interconnected._
- **Should `Steam ID Enrichment` be split into smaller, more focused modules?**
  _Cohesion score 0.08415300546448087 - nodes in this community are weakly interconnected._
- **Should `Catalog Validation` be split into smaller, more focused modules?**
  _Cohesion score 0.08215488215488216 - nodes in this community are weakly interconnected._