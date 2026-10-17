"""Select the deterministic Phase 0 catalog fixture."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
from pathlib import Path
import sys
from typing import Any, Mapping, Sequence


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.data_contract import ARRAY_FIELDS, validate_catalog  # noqa: E402


def _canonical_hash(records: Sequence[Mapping[str, Any]]) -> str:
    payload = json.dumps(
        list(records), ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _decade(record: Mapping[str, Any]) -> int:
    year = record.get("year")
    if isinstance(year, bool) or not isinstance(year, int):
        raise ValueError("fixture selection requires integer year values")
    return year // 10 * 10


def _coverage(record: Mapping[str, Any]) -> int:
    return sum(bool(record.get(field)) for field in ARRAY_FIELDS)


def _stable_key(record: Mapping[str, Any]) -> tuple[Any, ...]:
    return (
        str(record.get("slug", "")),
        str(record.get("id", "")),
    )


def _choose_bucket(records: list[Mapping[str, Any]], count: int) -> list[dict[str, Any]]:
    """Choose three records while preserving available metadata variation."""

    if count < 1 or len(records) < count:
        raise ValueError(f"decade bucket cannot provide {count} records")
    remaining = list(records)
    chosen: list[dict[str, Any]] = []

    ranking = [
        lambda record: (
            "steamAppId" in record,
            bool(record.get("themes")),
            _coverage(record),
            _stable_key(record),
        ),
        lambda record: (
            "steamAppId" not in record,
            not bool(record.get("themes")),
            -_coverage(record),
            _stable_key(record),
        ),
        lambda record: (
            _coverage(record),
            "steamAppId" not in record,
            not bool(record.get("themes")),
            _stable_key(record),
        ),
    ]
    while len(chosen) < count:
        rank = ranking[min(len(chosen), len(ranking) - 1)]
        selected = min(remaining, key=rank)
        chosen.append(copy.deepcopy(dict(selected)))
        remaining.remove(selected)
    return chosen


def select_fixture(
    records: Sequence[Mapping[str, Any]], size: int = 21, selector_version: str = "v1"
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Return a deterministic stratified fixture and its audit manifest."""

    if not isinstance(size, int) or size < 1:
        raise ValueError("fixture size must be a positive integer")
    if not selector_version.strip():
        raise ValueError("selector_version must be non-empty")
    validation = validate_catalog(records, require_sources=True)
    if not validation.is_valid:
        raise ValueError("fixture input failed validation:\n" + "\n".join(validation.errors[:20]))

    buckets: dict[int, list[Mapping[str, Any]]] = {}
    for record in records:
        buckets.setdefault(_decade(record), []).append(record)
    decades = sorted(buckets)
    if not decades:
        raise ValueError("fixture selection requires at least one decade bucket")
    if size < len(decades):
        raise ValueError("fixture size cannot cover every decade bucket")
    if len(records) < size:
        raise ValueError("input cannot satisfy the requested fixture size")

    # Allocate the requested size within the strict per-decade capacity. The
    # normal Phase 0 target equals capacity; the reduction branch keeps the
    # selector useful for smaller explicit requests without exceeding three.
    quotas = {decade: min(3, len(buckets[decade])) for decade in decades}
    maximum_capacity = sum(quotas.values())
    if size > maximum_capacity:
        raise ValueError(
            f"requested fixture size {size} exceeds maximum capacity is {maximum_capacity} "
            "under the three-record-per-decade cap"
        )
    if size < len(decades):
        raise ValueError("fixture size cannot cover every decade bucket")
    while sum(quotas.values()) > size:
        candidates = [decade for decade in decades if quotas[decade] > 1]
        if not candidates:
            raise ValueError("decade strata cannot satisfy the requested fixture size")
        decade = max(candidates, key=lambda candidate: (quotas[candidate], -candidate))
        quotas[decade] -= 1

    fixture: list[dict[str, Any]] = []
    for decade in decades:
        fixture.extend(_choose_bucket(buckets[decade], quotas[decade]))

    optional_counts: dict[str, dict[str, int]] = {}
    for field in ARRAY_FIELDS:
        optional_counts[field] = {
            "present": sum(field in record for record in fixture),
            "missing": sum(field not in record for record in fixture),
            "empty": sum(field in record and not record[field] for record in fixture),
        }
    optional_counts["steamAppId"] = {
        "present": sum("steamAppId" in record for record in fixture),
        "missing": sum("steamAppId" not in record for record in fixture),
        "empty": 0,
    }
    manifest = {
        "schemaVersion": "phase0.catalog-fixture.v1",
        "selectorVersion": selector_version,
        "maxRecordsPerDecade": 3,
        "selectionCapacity": maximum_capacity,
        "sourceDatasetSha256": _canonical_hash(records),
        "recordCount": len(fixture),
        "fixtureRecordIds": [record["id"] for record in fixture],
        "decadeDistribution": {
            str(decade): sum(_decade(record) == decade for record in fixture)
            for decade in decades
        },
        "steamIdDistribution": {
            "present": optional_counts["steamAppId"]["present"],
            "missing": optional_counts["steamAppId"]["missing"],
        },
        "optionalFieldCounts": optional_counts,
        "selectionRationale": (
            "The selector allows at most three records per decade bucket. When a "
            "source bucket has fewer than three records, all available records are "
            "kept, and the requested size must not exceed the sum of "
            "min(3, bucket_size) across decades. "
            "Stable slug/ID ranking deliberately retains available Steam-ID and "
            "optional-metadata variation; this is a validation slice, not a claim of "
            "statistical representativeness."
        ),
    }
    return fixture, manifest


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("catalog JSON must contain a list")
    return payload


def _write(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--size", type=int, default=21)
    parser.add_argument("--selector-version", default="v1")
    parser.add_argument(
        "--source-dataset",
        type=Path,
        help="optional original dataset whose exact bytes are recorded in the manifest",
    )
    args = parser.parse_args(argv)
    def project_path(path: Path) -> Path:
        return path if path.is_absolute() else ROOT / path

    input_path = project_path(args.input)
    output_path = project_path(args.output)
    manifest_path = project_path(args.manifest)
    source_dataset = project_path(args.source_dataset) if args.source_dataset else input_path
    records = _load(input_path)
    fixture, manifest = select_fixture(records, size=args.size, selector_version=args.selector_version)
    # CLI provenance is the exact source file, rather than its canonicalized
    # in-memory representation, so operators can audit the selected source.
    manifest["sourceDatasetSha256"] = hashlib.sha256(source_dataset.read_bytes()).hexdigest()
    if source_dataset != input_path:
        manifest["selectionInputSha256"] = hashlib.sha256(input_path.read_bytes()).hexdigest()
    _write(output_path, fixture)
    _write(manifest_path, manifest)
    print(f"selected {len(fixture)} records -> {output_path}")
    print(f"manifest -> {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
