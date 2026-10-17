"""Build the Phase 0 procedural cover asset plan."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
from typing import Any, Mapping, Sequence


ROOT = Path(__file__).resolve().parents[1]


def _asset_key(record: Mapping[str, Any]) -> str:
    slug = record.get("slug")
    identifier = record.get("id")
    if isinstance(slug, str) and slug:
        return slug
    if isinstance(identifier, str) and identifier:
        return identifier.lower()
    raise ValueError("asset record requires a stable slug or id")


def build_asset_manifest(
    records: Sequence[Mapping[str, Any]], strategy: str = "procedural"
) -> dict[str, Any]:
    """Describe one planned, non-existent cover asset per fixture record."""

    if strategy != "procedural":
        raise ValueError("Phase 0 only supports the procedural strategy")
    assets: dict[str, dict[str, Any]] = {}
    for record in records:
        key = _asset_key(record)
        if key in assets:
            raise ValueError(f"duplicate asset key: {key}")
        title = record.get("name")
        year = record.get("year")
        if not isinstance(title, str) or not title.strip():
            raise ValueError(f"asset {key} requires a source title")
        if isinstance(year, bool) or not isinstance(year, int):
            raise ValueError(f"asset {key} requires a source year")
        assets[key] = {
            "assetKey": key,
            "strategy": "procedural",
            "status": "planned",
            "sourceRecordId": record.get("id"),
            "title": title,
            "year": year,
            "altTextInput": f"{title} ({year})",
            "composition": "open-for-design-system-definition",
            "sourceDependencies": ["catalog record title", "catalog record year"],
        }
    return {
        "schemaVersion": "phase0.asset-manifest.v1",
        "strategy": "procedural",
        "status": "planned",
        "recordCount": len(records),
        "assetCount": len(assets),
        "assets": assets,
        "honestyNote": (
            "Entries describe planned assets only. No generated image file is "
            "claimed or referenced in Phase 0."
        ),
    }


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("fixture JSON must contain a list")
    return payload


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(argv)
    input_path = args.input if args.input.is_absolute() else ROOT / args.input
    output_path = args.output if args.output.is_absolute() else ROOT / args.output
    manifest = build_asset_manifest(_load(input_path))
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"planned {manifest['assetCount']} procedural assets -> {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
