"""Run the data readiness stage: attach Wikipedia summaries and honest provenance.

This stage deliberately works on the QIDs that are already in the catalog.  It
never re-selects "top N games by sitelinks", because that would silently change
which games the catalog contains.

Safety rules, each learned from a review finding:

* The input file is read-only.  `output`, `report`, and `cache` must be distinct
  paths, and `main()` additionally requires every path to stay inside the
  project.  A candidate is written only after the full data contract with
  provenance required has passed.
* A candidate whose summary coverage fell below `MIN_SUMMARY_RATIO` is refused
  unless the caller explicitly passes `--allow-partial`.  A corrupt cache file
  fails the run instead of being silently treated as empty.
* ``retrievalMode: live`` describes a fetch that actually happened in this run.
  A run served entirely from the cache is labelled ``offline-snapshot`` and
  keeps the date of the live fetch recorded in ``meta.json``.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import sys
import time
from pathlib import Path
from typing import Any, Mapping, Sequence

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.data_contract import validate_catalog  # noqa: E402
from research.enrich_wikipedia import (  # noqa: E402
    HttpGet,
    QueryRunner,
    enrich_records,
    fetch_sitelinks,
    fetch_summaries,
)
from research.jsonio import read_json, write_json_atomic  # noqa: E402

LANGS = ("en", "id")
MIN_SUMMARY_RATIO = 0.95


def _resolved(path: Path) -> Path:
    return path.expanduser().resolve(strict=False)


def _inside(path: Path, parent: Path) -> bool:
    try:
        path.relative_to(parent)
        return True
    except ValueError:
        return False


def _display_path(path: Path) -> str:
    """Project-relative path for the report; absolute only outside the project."""

    try:
        return _resolved(path).relative_to(_resolved(ROOT)).as_posix()
    except ValueError:
        return str(_resolved(path))


def _check_distinct_paths(
    input_path: Path, output_path: Path, report_path: Path, cache_dir: Path
) -> None:
    named = (
        ("input", input_path),
        ("output", output_path),
        ("report", report_path),
        ("cache", cache_dir),
    )
    resolved = [(name, _resolved(path)) for name, path in named]
    for index, (name, path) in enumerate(resolved):
        for other_name, other_path in resolved[:index]:
            if path == other_path:
                raise ValueError(
                    f"--{name} must not point at the same file as --{other_name}: {path}"
                )
    cache_resolved = _resolved(cache_dir)
    for name, path in (("output", output_path), ("report", report_path)):
        if _inside(_resolved(path), cache_resolved):
            raise ValueError(
                f"--{name} must not live inside the cache directory: {path}"
            )


def _load(path: Path) -> list[dict[str, Any]]:
    payload = read_json(path)
    if payload is None:
        raise ValueError(f"input file does not exist: {path}")
    if not isinstance(payload, list):
        raise ValueError(f"catalog JSON must contain a list: {path}")
    return payload


def _read_cache(path: Path) -> dict[str, Any]:
    """Read a cache file; a corrupt file is an error, never an empty cache."""

    if not path.exists():
        return {}
    try:
        payload = read_json(path)
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"cache file is corrupt: {path}; refusing to continue with a silent empty cache. "
            f"Delete the file to rebuild it ({exc})"
        ) from exc
    if not isinstance(payload, dict):
        raise ValueError(f"cache file must contain a JSON object: {path}")
    return payload


def _resolve_sitelinks(
    qids: Sequence[str],
    cache_dir: Path,
    *,
    offline: bool,
    injected: Mapping[str, Any] | None,
    query_runner: QueryRunner | None,
) -> tuple[dict[str, Any], bool]:
    """Return (sitelinks, fetched).  Injected data is in-memory only."""

    if injected is not None:
        return dict(injected), False

    path = cache_dir / "sitelinks.json"
    cached = _read_cache(path)
    missing = [qid for qid in dict.fromkeys(qids) if qid not in cached]
    if not missing or offline:
        return cached, False

    fetched_links = fetch_sitelinks(missing, query_runner=query_runner)
    for qid in missing:
        # An empty entry records "asked, no sitelink" so the cache stays
        # complete and the next run does not ask again.
        cached.setdefault(qid, {})
    cached.update(fetched_links)
    write_json_atomic(path, cached)
    return cached, True


def _resolve_summaries(
    records: Sequence[Mapping[str, Any]],
    sitelinks: Mapping[str, Mapping[str, str]],
    cache_dir: Path,
    *,
    offline: bool,
    injected: Mapping[str, Mapping[str, Any]] | None,
    http_get: HttpGet | None,
) -> tuple[dict[str, dict[str, Any]], bool]:
    """Return (summaries_by_lang, fetched).  Injected data is in-memory only."""

    if injected is not None:
        return {lang: dict(entries) for lang, entries in injected.items()}, False

    resolved: dict[str, dict[str, Any]] = {}
    fetched = False
    for lang in LANGS:
        path = cache_dir / f"summaries-{lang}.json"
        cached = _read_cache(path)
        if offline:
            resolved[lang] = cached
            continue

        titles = [
            links[lang]
            for links in sitelinks.values()
            if isinstance(links, Mapping) and links.get(lang)
        ]
        pending = [title for title in dict.fromkeys(titles) if title not in cached]
        if pending:
            fetch_summaries(titles, lang, http_get=http_get, cache=cached, cache_path=path)
            fetched = True
            cached = _read_cache(path)

        # A sitelink title without a page is retried once under the record's
        # own name, which is how Fate/stay night's article is reachable.
        names: list[str] = []
        for record in records:
            qid = str(record.get("id", ""))
            title = (sitelinks.get(qid) or {}).get(lang)
            name = str(record.get("name") or "")
            if not title or not name or title == name:
                continue
            if title in cached or name in cached:
                continue
            if name not in names:
                names.append(name)
        if names:
            fetch_summaries(names, lang, http_get=http_get, cache=cached, cache_path=path)
            fetched = True
            cached = _read_cache(path)

        resolved[lang] = cached
    return resolved, fetched


def run(
    input_path: Path,
    output_path: Path,
    report_path: Path,
    cache_dir: Path,
    *,
    retrieved_at: str,
    offline: bool = False,
    sitelinks: Mapping[str, Any] | None = None,
    summaries: Mapping[str, Mapping[str, Any]] | None = None,
    query_runner: QueryRunner | None = None,
    http_get: HttpGet | None = None,
    allow_partial: bool = False,
    allow_shrink: bool = False,
    min_summary_ratio: float = MIN_SUMMARY_RATIO,
    baseline_retrieved_at: str | None = None,
) -> dict[str, Any]:
    """Enrich `input_path` into `output_path` and write a readiness report."""

    started = time.time()
    input_path = Path(input_path)
    output_path = Path(output_path)
    report_path = Path(report_path)
    cache_dir = Path(cache_dir)
    _check_distinct_paths(input_path, output_path, report_path, cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)

    records = _load(input_path)
    qids = [str(record.get("id", "")) for record in records]

    links, links_fetched = _resolve_sitelinks(
        qids, cache_dir, offline=offline, injected=sitelinks, query_runner=query_runner
    )
    summaries_by_lang, summaries_fetched = _resolve_summaries(
        records, links, cache_dir, offline=offline, injected=summaries, http_get=http_get
    )
    fetched = links_fetched or summaries_fetched

    # Provenance must describe what actually happened.  Only a run that fetched
    # something may date fresh live data or refresh meta.json; a cache-only run
    # keeps the original live date and never claims to be live itself.
    if fetched:
        provenance_live = True
        provenance_at = retrieved_at
        write_json_atomic(cache_dir / "meta.json", {"retrievedAt": retrieved_at, "mode": "live"})
    else:
        meta = _read_cache(cache_dir / "meta.json")
        if meta.get("mode") == "live" and isinstance(meta.get("retrievedAt"), str) and meta["retrievedAt"]:
            provenance_live = True
            provenance_at = meta["retrievedAt"]
        else:
            provenance_live = False
            provenance_at = retrieved_at

    enriched, stats = enrich_records(
        records,
        links,
        summaries_by_lang,
        provenance_at,
        live=provenance_live,
        wikidata_retrieved_at=baseline_retrieved_at,
    )

    validation = validate_catalog(enriched, require_sources=True)
    if not validation.is_valid:
        raise ValueError(
            "candidate failed the data contract; nothing was written:\n"
            + "\n".join(validation.errors[:20])
        )
    if not enriched:
        raise ValueError("pipeline produced no records; nothing was written")

    record_count = len(enriched)
    coverage_ratio = stats["with_summary"] / record_count
    gate_passed = coverage_ratio >= min_summary_ratio
    if not gate_passed and not allow_partial:
        raise ValueError(
            f"summary coverage is {stats['with_summary']}/{record_count} "
            f"({coverage_ratio:.1%}), below the {min_summary_ratio:.0%} gate; refusing to write "
            "the candidate. Re-run with network access, or pass --allow-partial to accept a "
            "partial dataset."
        )

    if output_path.exists():
        try:
            existing = read_json(output_path)
        except json.JSONDecodeError as exc:
            raise ValueError(
                f"existing output cannot be safely compared: {output_path}: {exc}"
            ) from exc
        if isinstance(existing, list) and len(existing) > record_count and not allow_shrink:
            raise ValueError(
                f"refusing to replace an existing catalog of {len(existing)} records with "
                f"{record_count}; pass --allow-shrink to accept the smaller catalog"
            )

    write_json_atomic(output_path, enriched)

    report: dict[str, Any] = {
        "retrievedAt": provenance_at,
        "retrievalMode": "live" if fetched else "offline-snapshot",
        "run_mode": "offline" if offline else "live",
        "baselineRetrievedAt": baseline_retrieved_at,
        "record_count": record_count,
        "valid": bool(validation.is_valid and (gate_passed or allow_partial)),
        "validation": {"valid": validation.is_valid, "error_count": len(validation.errors)},
        "gate": {
            "min_summary_ratio": min_summary_ratio,
            "with_summary_ratio": round(coverage_ratio, 4),
            "passed": gate_passed,
            "partial_allowed": allow_partial,
        },
        "seconds": round(time.time() - started, 1),
        "coverage": {
            "records": record_count,
            "with_summary": stats["with_summary"],
            "with_summary_en": stats["with_summary_en"],
            "with_summary_id": stats["with_summary_id"],
            "truncated_summaries": stats["truncated"],
            "with_sources": sum(1 for record in enriched if record.get("sources")),
            "summary_lang": stats["summary_lang"],
            "missing_sitelink": stats["missing_sitelink"],
            "rejected_disambiguation": stats["rejected_disambiguation"],
            "rejected_untrusted": stats["rejected_untrusted"],
            "rejected_redirect": stats["rejected_redirect"],
            "rejected_quality": stats["rejected_quality"],
        },
        "input": _display_path(input_path),
        "output": _display_path(output_path),
        "report": _display_path(report_path),
        "cache": _display_path(cache_dir),
    }
    write_json_atomic(report_path, report)
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--report", required=True, type=Path)
    parser.add_argument("--cache", required=True, type=Path)
    parser.add_argument("--offline", action="store_true", help="use only cached responses")
    parser.add_argument("--retrieved-at", default=None, help="ISO date of the live fetch")
    parser.add_argument(
        "--baseline-retrieved-at",
        default=None,
        help="ISO date the metadata backbone was fetched (defaults to --retrieved-at)",
    )
    parser.add_argument(
        "--allow-partial",
        action="store_true",
        help=f"accept a candidate with less than {MIN_SUMMARY_RATIO:.0%} summary coverage",
    )
    parser.add_argument(
        "--allow-shrink",
        action="store_true",
        help="allow replacing an existing catalog that has more records",
    )
    args = parser.parse_args(argv)

    def project_path(label: str, value: Path) -> Path:
        resolved = _resolved(value if value.is_absolute() else ROOT / value)
        if not _inside(resolved, _resolved(ROOT)):
            raise ValueError(f"--{label} must stay inside the project: {value}")
        return resolved

    retrieved_at = args.retrieved_at or datetime.now(timezone.utc).date().isoformat()
    try:
        report = run(
            project_path("input", args.input),
            project_path("output", args.output),
            project_path("report", args.report),
            project_path("cache", args.cache),
            retrieved_at=retrieved_at,
            offline=args.offline,
            allow_partial=args.allow_partial,
            allow_shrink=args.allow_shrink,
            baseline_retrieved_at=args.baseline_retrieved_at,
        )
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"data readiness failed: {exc}", file=sys.stderr)
        return 1

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
