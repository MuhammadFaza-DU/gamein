# Graph Report - gamein  (2026-10-17)

## Corpus Check
- 11 files · ~88,684 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 82 nodes · 72 edges · 15 communities (9 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9d8ab03a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Wikidata Catalog Cleaning
- Video Game Catalog Fetch
- Steam App ID Enrichment
- Description Source Coverage
- Wikipedia Description Probe
- Dataset Defect Fixes
- PRD v2 Draft: gamein
- 4. Technical Specifications
- 2. User Experience & Functionality
- 1. Executive Summary
- 2.4 User Stories and Acceptance Criteria
- Probe: deskripsi Wikipedia sebagai pengganti stub Wikidata
- Cakupan sumber deskripsi (sampel acak)
- 5. Risks & Roadmap

## God Nodes (most connected - your core abstractions)
1. `4. Technical Specifications` - 10 edges
2. `PRD v2 Draft: gamein` - 7 edges
3. `1. Executive Summary` - 6 edges
4. `2. User Experience & Functionality` - 6 edges
5. `2.4 User Stories and Acceptance Criteria` - 6 edges
6. `5. Risks & Roadmap` - 5 edges
7. `Probe: deskripsi Wikipedia sebagai pengganti stub Wikidata` - 5 edges
8. `Cakupan sumber deskripsi (sampel acak)` - 5 edges
9. `2.3 Core User Flow` - 4 edges
10. `3. AI System Requirements` - 4 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (15 total, 5 thin omitted)

### Community 0 - "Wikidata Catalog Cleaning"
Cohesion: 0.25
Nodes (5): fix(), Clean the raw Wikidata catalog. Defects found in the raw pull and how they are…, Replace a QID with its label; leave normal strings untouched., Map QID -> label using one SPARQL query (avoids Wikimedia API rate limits)., resolve_via_sparql()

### Community 7 - "PRD v2 Draft: gamein"
Cohesion: 0.20
Nodes (9): 3.1 Runtime, 3.2 Build-time assistance, 3.3 Evaluation Strategy, 3. AI System Requirements, A.1 Yang sudah terverifikasi, A.2 Yang belum siap atau perlu diperbaiki, A.3 Gate sebelum workflow build, Appendix A: Current Evidence and Resource Readiness (+1 more)

### Community 8 - "4. Technical Specifications"
Cohesion: 0.20
Nodes (10): 4.1 Proposed Architecture, 4.2 Data Contract, 4.3 Provenance and Licensing, 4.4 Asset Pipeline, 4.5 Search and Filter, 4.6 Localization, 4.7 Accessibility and States, 4.8 Security and Privacy (+2 more)

### Community 9 - "2. User Experience & Functionality"
Cohesion: 0.25
Nodes (8): 2.1 User Personas, 2.2 Information Architecture, 2.3 Core User Flow, 2.5 Non-Goals, 2. User Experience & Functionality, Flow pendukung: bermain, Flow pendukung: membaca, Flow utama: menemukan game

### Community 10 - "1. Executive Summary"
Cohesion: 0.33
Nodes (6): 1. Executive Summary, Keputusan konsep yang sudah diterapkan di draft ini, Problem Statement, Product Promise, Proposed Solution, Success Criteria

### Community 11 - "2.4 User Stories and Acceptance Criteria"
Cohesion: 0.33
Nodes (6): 2.4 User Stories and Acceptance Criteria, A. Katalog dan penemuan, B. Beranda dan hubungan konten, C. Main dan mini-game, D. Baca dan editorial, E. Akses dan locale

### Community 12 - "Probe: deskripsi Wikipedia sebagai pengganti stub Wikidata"
Cohesion: 0.33
Nodes (5): Catatan lisensi, Hasil: **7/8** berhasil mengambil ringkasan nyata, Pemetaan ke artikel Wikipedia: 7/8, Probe: deskripsi Wikipedia sebagai pengganti stub Wikidata, Sampel (deskripsi Wikidata saat ini)

### Community 13 - "Cakupan sumber deskripsi (sampel acak)"
Cohesion: 0.33
Nodes (5): 1. Wikipedia (lewat sitelink Wikidata), 2. Uji ambil teks nyata (idwiki), 3. Steam Store appdetails (hanya untuk 760 game ber-steamAppId), Cakupan sumber deskripsi (sampel acak), Catatan lisensi per sumber

### Community 14 - "5. Risks & Roadmap"
Cohesion: 0.40
Nodes (5): 5.1 Phased Rollout, 5.2 Technical and Product Risks, 5.3 Open Decisions, 5.4 Non-Blocking Assumptions for This Draft, 5. Risks & Roadmap

## Knowledge Gaps
- **43 isolated node(s):** `Problem Statement`, `Proposed Solution`, `Success Criteria`, `Product Promise`, `Keputusan konsep yang sudah diterapkan di draft ini` (+38 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 64 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PRD v2 Draft: gamein` connect `PRD v2 Draft: gamein` to `4. Technical Specifications`, `2. User Experience & Functionality`, `1. Executive Summary`, `5. Risks & Roadmap`?**
  _High betweenness centrality (0.239) - this node is a cross-community bridge._
- **Why does `2. User Experience & Functionality` connect `2. User Experience & Functionality` to `2.4 User Stories and Acceptance Criteria`, `PRD v2 Draft: gamein`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Why does `4. Technical Specifications` connect `4. Technical Specifications` to `PRD v2 Draft: gamein`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **What connects `Problem Statement`, `Proposed Solution`, `Success Criteria` to the rest of the system?**
  _43 weakly-connected nodes found - possible documentation gaps or missing edges._