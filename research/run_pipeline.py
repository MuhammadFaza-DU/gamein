"""Run the Phase 0 research stages with explicit paths and atomic output."""

from __future__ import annotations

import argparse
from dataclasses import dataclass, asdict
from datetime import date
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import uuid
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.clean_wikidata import clean_catalog  # noqa: E402
from research.data_contract import normalize_record, validate_catalog  # noqa: E402
from research.enrich_steam_appid import enrich_catalog  # noqa: E402
from research.fetch_wikidata import fetch_games  # noqa: E402
from research.fix_dataset import fix_dataset  # noqa: E402


@dataclass(frozen=True)
class PipelineReport:
    record_count: int
    output_path: str
    work_dir: str
    stage_paths: dict[str, str]
    validation_errors: list[str]

    @property
    def is_valid(self) -> bool:
        return not self.validation_errors

    def to_dict(self) -> dict[str, Any]:
        return asdict(self) | {"valid": self.is_valid}


def _load_records(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError(f"catalog JSON must contain a list: {path}")
    return payload


def _write_records(path: Path, records: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(records, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def _atomic_write(output_path: Path, records: list[dict[str, Any]]) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary_name = tempfile.mkstemp(
        prefix=f".{output_path.name}.", suffix=".tmp", dir=output_path.parent
    )
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(records, handle, ensure_ascii=False, indent=1)
            handle.write("\n")
        os.replace(temporary_name, output_path)
    except Exception:
        try:
            os.unlink(temporary_name)
        except FileNotFoundError:
            pass
        raise


def _resolved(path: Path) -> Path:
    return path.expanduser().resolve(strict=False)


def _inside(path: Path, parent: Path) -> bool:
    try:
        path.relative_to(parent)
        return True
    except ValueError:
        return False


def _check_paths(input_path: Path | None, output_path: Path, work_dir: Path) -> dict[str, Path]:
    root = _resolved(ROOT)
    input_resolved = _resolved(input_path) if input_path is not None else None
    output_resolved = _resolved(output_path)
    work_resolved = _resolved(work_dir)
    if not _inside(output_resolved, root) or not _inside(work_resolved, root):
        raise ValueError("pipeline input/output/work paths must remain inside the project")
    if input_resolved is not None and not _inside(input_resolved, root):
        raise ValueError("pipeline input/output/work paths must remain inside the project")
    stage_paths = {
        name: work_resolved / filename
        for name, filename in {
            "raw": "raw.json",
            "clean": "clean.json",
            "fixed": "fixed.json",
            "enriched": "enriched.json",
        }.items()
    }
    if input_resolved is not None and (_resolved(input_resolved) == output_resolved or _inside(input_resolved, work_resolved)):
        raise ValueError("pipeline input aliases output or lies inside work directory")
    if _inside(output_resolved, work_resolved) or any(
        output_resolved == stage for stage in stage_paths.values()
    ):
        raise ValueError("pipeline output aliases an intermediate stage or lies inside work directory")
    if input_resolved is not None and any(input_resolved == stage for stage in stage_paths.values()):
        raise ValueError("pipeline input aliases an intermediate stage")
    return {"input": input_resolved, "output": output_resolved, "work": work_resolved, **stage_paths}


def _source_entry(record: dict[str, Any], retrieved_at: str) -> dict[str, str]:
    identifier = record.get("id", "")
    return {
        "kind": "wikidata",
        "id": identifier,
        "url": f"https://www.wikidata.org/wiki/{identifier}",
        "retrievedAt": retrieved_at,
        "retrievalMode": "offline-snapshot",
        "note": "Offline metadata preparation; source was not live re-fetched.",
    }


def run_pipeline(
    count: int,
    output_path: Path,
    work_dir: Path,
    enrich_steam: bool = True,
    *,
    input_path: Path | None = None,
    retrieved_at: str | None = None,
    allow_shrink: bool = False,
) -> PipelineReport:
    """Run fetch (or local input), clean, fix, enrich, and validate stages.

    The final output is replaced only after all records have been normalized,
    provenance has been attached, and strict validation succeeds.  Existing
    output bytes therefore survive any stage or validation failure.
    """

    if count < 1:
        raise ValueError("count must be at least 1")
    paths = _check_paths(Path(input_path) if input_path is not None else None, Path(output_path), Path(work_dir))
    input_path = paths["input"]
    output_path = paths["output"]
    work_dir = paths["work"]
    stage_paths = {name: paths[name] for name in ("raw", "clean", "fixed", "enriched")}
    work_dir.mkdir(parents=True, exist_ok=True)

    if input_path is None:
        fetched = fetch_games(count, stage_paths["raw"])
        if len(fetched) > count:
            _write_records(stage_paths["raw"], fetched[:count])
    else:
        source_records = _load_records(input_path)
        if len(source_records) < count:
            raise ValueError(f"input has {len(source_records)} records; requested {count}")
        _write_records(stage_paths["raw"], source_records[:count])

    if input_path is None:
        clean_catalog(stage_paths["raw"], stage_paths["clean"])
    else:
        clean_catalog(stage_paths["raw"], stage_paths["clean"], resolver=lambda _: {})
    fix_dataset(stage_paths["clean"], stage_paths["fixed"])
    if enrich_steam:
        enrich_catalog(stage_paths["fixed"], stage_paths["enriched"])
    else:
        shutil.copyfile(stage_paths["fixed"], stage_paths["enriched"])

    retrieved = retrieved_at or date.today().isoformat()
    candidate = []
    for record in _load_records(stage_paths["enriched"]):
        normalized = normalize_record(record)
        normalized["sources"] = [_source_entry(normalized, retrieved)]
        candidate.append(normalized)

    if not candidate:
        raise ValueError("pipeline produced no records; existing output was not replaced")

    validation = validate_catalog(candidate, require_sources=True)
    if not validation.is_valid:
        raise ValueError("pipeline candidate failed validation:\n" + "\n".join(validation.errors))

    if output_path.exists():
        try:
            existing_records = _load_records(output_path)
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            raise ValueError(f"existing output cannot be safely compared: {output_path}: {exc}") from exc
        if len(candidate) < len(existing_records) and not allow_shrink:
            raise ValueError(
                f"refusing to replace existing catalog with fewer records "
                f"({len(candidate)} < {len(existing_records)}); use allow_shrink=True or --allow-shrink"
            )
    _atomic_write(output_path, candidate)
    return PipelineReport(
        record_count=len(candidate),
        output_path=str(output_path),
        work_dir=str(work_dir),
        stage_paths={name: str(path) for name, path in stage_paths.items()},
        validation_errors=[],
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", required=True, type=int)
    parser.add_argument("--input", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--work-dir", required=True, type=Path)
    parser.add_argument("--skip-steam", action="store_true")
    parser.add_argument("--allow-shrink", action="store_true")
    args = parser.parse_args(argv)
    def project_path(path: Path) -> Path:
        return path if path.is_absolute() else ROOT / path

    try:
        report = run_pipeline(
            count=args.count,
            output_path=project_path(args.output),
            work_dir=project_path(args.work_dir),
            enrich_steam=not args.skip_steam,
            input_path=project_path(args.input) if args.input else None,
            allow_shrink=args.allow_shrink,
        )
    except (OSError, ValueError, RuntimeError, json.JSONDecodeError) as exc:
        print(f"Pipeline failed: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(report.to_dict(), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
