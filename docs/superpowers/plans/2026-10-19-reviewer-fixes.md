# Reviewer Fixes — Data Readiness Gate (Fase B)

> Working plan for the 8 read-only reviewer findings (C-1, H-1..H-3, M-1..M-4)
> plus the LOW items L-1/L-2/L-4 that the reviewer's recommendations cover.
> Source: read-only reviewer report (sessions `ses_ead963490ffecaI6EgfVcRMpXY`),
> summarized in `research/reports/data-readiness-gate.md` section 14 (to be added).

**Findings → planned fix**

| # | Sev | Fix |
|---|---|---|
| C-1 | CRITICAL | Coverage gate before writing output (`>= 95%` summaries, `--allow-partial` to waive); corrupt cache fails loudly instead of `{}`; refuse-to-shrink guard |
| H-1 | HIGH | Refuse `output == input` (and aliases) via `resolve()` comparison, before any write |
| H-2 | HIGH | `retrievalMode: live` only when a fetch actually happened this run; `meta.json` only after a successful fetch; cache-only runs stay `offline-snapshot` with the meta date |
| H-3 | HIGH | Word-boundary token matching (done); year requirement for single-token names **rejected with measurement** (20 correct records would be lost; catalog years themselves are wrong for e.g. Fable/The Crew) |
| M-1 | MEDIUM | CLI containment guard for `--input/--output/--report/--cache` (inside project root) |
| M-2 | MEDIUM | Atomic + BOM-tolerant cache IO via `research/jsonio.py`; sitelink cache extended when QIDs are missing |
| M-3 | MEDIUM | `readiness.json`: computed `valid`, `validation`/`gate` objects, project-relative paths (no local path leak) |
| M-4 | MEDIUM | Correct report §10 numbers: name 1.490/1.492, title 1.491/1.492, max 1.492; Pokémon Yellow 1,00; median 1.464,5 |
| L-1 | LOW | Injected data is in-memory only; never persisted into the real cache |
| L-2 | LOW | `meta.json` written only when a fetch succeeded (date describes the cache, not the run) |
| L-4 | LOW | `_trim_summary`: sentence path keeps `max_chars` window; ellipsis path reserves one char, result never exceeds cap |
| rec 9 | — | Record-name fallback when the sitelink title has no page (Fate/stay night) |

**Tasks**

- [x] 1. Tests first: `test_jsonio.py` (BOM, atomic, no temp litter)
- [x] 2. Tests first: enrich regressions (substring cases Oni/Sonic + gameplay, trim cap, name fallback)
- [x] 3. Tests first: orchestrator (aliases, corrupt cache, BOM cache, cache extension, provenance/meta, gate, allow-partial, shrink, injection-not-persisted, CLI containment)
- [x] 4. Implement: `enrich_wikipedia.py` (trim + fallback), `run_data_readiness.py` (gates, provenance, paths, strict cache IO)
- [x] 5. Full Python suite green (126 tests)
- [x] 6. Live run for the fallback fetch → scratch output; inspect diff vs current `data/enriched/games.json`
- [x] 7. Offline re-run → real `data/enriched/`; byte-identical live-vs-offline check; `validate_dataset --require-sources`
- [x] 8. Update `research/reports/data-readiness-gate.md` (§5/§10 numbers + new sections 14/15) and `CHECKPOINT.md` §17
- [x] 9. Web suite: `npx vitest run`, `npm run check`, `npm run build`
- [x] 10. Read-only reviewer subagent verifies the fixes (findings table + numbers)
- [ ] 11. Report to user; popup for the three pending decisions + checkpoint offer

**Tambahan di luar 8 temuan (disetujui user 2026-10-19):**

- [x] `research/corrections/genres.json` + `years.json` + `research/apply_corrections.py` (TDD, 17 test)
- [x] `data/corrected/games.json` (baseline + 72 koreksi) dan `data/enriched/` diperbarui dari input terkoreksi

**Acceptance criteria**

- Every finding either fixed with a test that fails without the fix, or documented
  as a measured, reasoned deviation (only H-3's year part).
- `data/games.json` untouched (hash `CC823B01…B48331`).
- Offline re-run of the final cache reproduces the shipped `data/enriched/games.json` byte-identically.
- Report numbers reproducible from the shipped caches.
