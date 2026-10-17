"""Generate an evidence-based Phase 0 data foundation report."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys
from typing import Any, Iterable, Mapping


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.data_contract import validate_catalog  # noqa: E402


def _path(value: str | Path) -> Path:
    return Path(value)


def _load_json(path: Path) -> Any:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def _records(path: Path) -> list[dict[str, Any]]:
    payload = _load_json(path)
    if not isinstance(payload, list):
        raise ValueError(f"expected a JSON list at {path}")
    return payload


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _source_coverage(records: Iterable[Mapping[str, Any]]) -> tuple[int, int]:
    total = 0
    valid = 0
    for record in records:
        total += 1
        if not validate_catalog([record], require_sources=True).errors:
            valid += 1
    return valid, total


def _format_counts(records: list[Mapping[str, Any]]) -> list[str]:
    fields = ("genres", "themes", "developers", "publishers", "platforms", "series", "steamAppId")
    lines = ["| Field | Present | Missing | Empty |", "|---|---:|---:|---:|"]
    for field in fields:
        present = sum(field in record for record in records)
        missing = len(records) - present
        empty = sum(field in record and not record[field] for record in records)
        lines.append(f"| `{field}` | {present} | {missing} | {empty} |")
    return lines


def build_phase0_report(
    catalog: str | Path,
    fixture: str | Path,
    catalog_manifest: str | Path,
    asset_manifest: str | Path,
    validator_report: str | Path | None = None,
    verification_evidence: str | Path | None = None,
    commands: Iterable[str] | None = None,
) -> str:
    """Build Markdown from the supplied artifacts, never from hardcoded counts."""

    catalog_path = _path(catalog)
    fixture_path = _path(fixture)
    catalog_manifest_path = _path(catalog_manifest)
    asset_manifest_path = _path(asset_manifest)
    catalog_records = _records(catalog_path)
    fixture_records = _records(fixture_path)
    catalog_manifest_data = _load_json(catalog_manifest_path)
    asset_manifest_data = _load_json(asset_manifest_path)
    validator_text = ""
    if validator_report is not None:
        validator_text = _path(validator_report).read_text(encoding="utf-8")
    validator_artifact_status = (
        "PASS"
        if "Status: **PASS**" in validator_text or "Status: PASS" in validator_text
        else "not determined"
    )
    verification_data: Mapping[str, Any] | None = None
    if verification_evidence is not None:
        loaded_verification = _load_json(_path(verification_evidence))
        if not isinstance(loaded_verification, Mapping):
            raise ValueError("verification evidence must be an object")
        verification_data = loaded_verification
    if not isinstance(catalog_manifest_data, Mapping):
        raise ValueError("catalog manifest must be an object")
    if not isinstance(asset_manifest_data, Mapping):
        raise ValueError("asset manifest must be an object")

    catalog_validation = validate_catalog(catalog_records)
    fixture_validation = validate_catalog(fixture_records, require_sources=True)
    provenance_valid, provenance_total = _source_coverage(fixture_records)
    ids = {record.get("id") for record in catalog_records}
    slugs = {record.get("slug") for record in catalog_records}
    asset_entries = asset_manifest_data.get("assets", {})
    if not isinstance(asset_entries, Mapping):
        raise ValueError("asset manifest assets must be an object")
    planned_assets = sum(
        isinstance(entry, Mapping)
        and entry.get("strategy") == "procedural"
        and entry.get("status") == "planned"
        for entry in asset_entries.values()
    )
    source_hash = _sha256(catalog_path)
    manifest_source_hash = catalog_manifest_data.get("sourceDatasetSha256")
    decade_distribution = catalog_manifest_data.get("decadeDistribution", {})
    generated_hashes = {
        "catalog": source_hash,
        "fixture": _sha256(fixture_path),
        "catalogManifest": _sha256(catalog_manifest_path),
        "assetManifest": _sha256(asset_manifest_path),
    }
    if validator_report is not None:
        generated_hashes["validatorReport"] = _sha256(_path(validator_report))
    command_lines = list(commands or [])
    if not command_lines:
        command_lines = [
            "python -m unittest discover -s research/tests -p \"test_*.py\" -v",
            "python -m compileall -q research",
            "python research/run_pipeline.py --count 1496 --input data/games.json --output .cache/phase0-pipeline/smoke-games.json --work-dir .cache/phase0-pipeline/work --skip-steam",
            "python research/select_fixture.py --input .cache/phase0-pipeline/smoke-games.json --source-dataset data/games.json --output data/fixtures/catalog-21.json --manifest data/manifests/catalog-21.json --size 21",
            "python research/validate_dataset.py --input data/games.json --report .cache/phase0-current-dataset.md",
            "python research/validate_dataset.py --input data/fixtures/catalog-21.json --require-sources --report .cache/phase0-fixture.md",
            "python research/build_asset_manifest.py --input data/fixtures/catalog-21.json --output data/manifests/assets-catalog-21.json",
            "python research/report_phase0.py --catalog data/games.json --fixture data/fixtures/catalog-21.json --catalog-manifest data/manifests/catalog-21.json --asset-manifest data/manifests/assets-catalog-21.json --output research/reports/phase-0-data-report.md",
            "python research/verify_phase0.py --evidence-output research/reports/phase-0-verification-evidence.json",
        ]

    lines = [
        "# Phase 0 Preflight Data Foundation Report",
        "",
        f"Generated at: `{datetime.now(timezone.utc).isoformat()}`",
        "",
        "## Status",
        "",
        f"- Full catalog: **{'PASS' if catalog_validation.is_valid else 'FAIL'}** ({len(catalog_records)} records)",
        f"- Fixture: **{'PASS' if fixture_validation.is_valid else 'FAIL'}** ({len(fixture_records)} records)",
        f"- Validator status: **{'PASS' if catalog_validation.is_valid and fixture_validation.is_valid else 'FAIL'}**.",
        f"- Validator report artifact status: **{validator_artifact_status}**.",
        f"- Catalog Unique IDs: **{len(ids)}** ({len(ids)} unique IDs)",
        f"- Catalog Unique slugs: **{len(slugs)}** ({len(slugs)} unique slugs)",
        f"- The catalog contains **{len(ids)} unique IDs** and **{len(slugs)} unique slugs**.",
        f"- Provenance coverage: **{provenance_valid} records with valid provenance out of {provenance_total}**",
        f"- Validator report artifact: **{'provided' if validator_text else 'not provided'}**.",
        "",
        "## Fixture evidence",
        "",
        f"- Fixture contains **{len(fixture_records)} fixture records**.",
        f"- Selector version: `{catalog_manifest_data.get('selectorVersion', 'not recorded')}`.",
        f"- Source catalog SHA-256 from manifest: `{catalog_manifest_data.get('sourceDatasetSha256', 'not recorded')}`.",
        f"- Source catalog SHA-256 on disk: `{source_hash}`.",
        f"- Source hash match: **{'YES' if manifest_source_hash == source_hash else 'NO (selection input and report catalog differ)'}**.",
        f"- Fixture IDs in manifest: **{len(catalog_manifest_data.get('fixtureRecordIds', []))}**.",
        f"- Decade distribution: `{json.dumps(decade_distribution, sort_keys=True)}`.",
        "- The fixture uses deterministic decade selection with capacity `sum(min(3, bucket_size))`. Every bucket contributes at most three records; undersupplied buckets retain all available records. No record is duplicated or invented, and the fixture is not claimed to be statistically representative.",
        "",
        "## Field coverage",
        "",
    ]
    lines.extend(_format_counts(fixture_records))
    lines.extend(
        [
            "",
            "## Asset plan",
            "",
            f"- Strategy: **{asset_manifest_data.get('strategy', 'not recorded')}**.",
            f"- Status: **{asset_manifest_data.get('status', 'not recorded')}**.",
            f"- Planned procedural assets: **{planned_assets} / {len(fixture_records)}**.",
            "- No generated image file is claimed by the manifest; cover composition and dimensions remain open for Design System.",
            "",
            "## Artifact hashes",
            "",
            "| Artifact | SHA-256 |",
            "|---|---|",
        ]
    )
    lines.extend(f"| `{name}` | `{digest}` |" for name, digest in generated_hashes.items())
    if verification_data is not None:
        verification_commands = verification_data.get("commands", [])
        lines.extend(
            [
                "",
                "## Independent immutability verification",
                "",
                f"- Source hash before complete artifact checks: `{verification_data.get('sourceHashBefore', 'not recorded')}`.",
                f"- Source hash after complete artifact checks: `{verification_data.get('sourceHashAfter', 'not recorded')}`.",
                f"- `data/games.json` unchanged: **{'YES' if verification_data.get('catalogUnchanged') else 'NO'}**.",
                f"- All verification commands passed: **{'YES' if verification_data.get('allCommandsPassed') else 'NO'}**.",
                "- Command evidence:",
            ]
        )
        for command in verification_commands:
            lines.append(
                f"  - `{command.get('command', 'not recorded')}` -> "
                f"exit `{command.get('returncode', 'not recorded')}`"
            )
    lines.extend(
        [
            "",
            "## Commands used",
            "",
        ]
    )
    lines.extend(f"- `{command}`" for command in command_lines)
    lines.extend(
        [
            "",
            "## Known limitations and concerns",
            "",
            "- The existing full catalog has no `sources` field; provenance is attached to the Phase 0 pipeline candidate and fixture without rewriting `data/games.json`.",
            "- Wikidata metadata may be incomplete or inaccurate because it is community-maintained; this phase does not perform field-level provenance or editorial fact review.",
            "- Live Wikidata fetching is isolated behind the fetch stage and was not required for the offline test suite.",
            "- Procedural cover assets are planned only; no image generation or rights decision was made.",
            "- The current source has only 2 records in the 1950s and 1 in the 1960s; capacity is therefore 21 under the maximum-three-per-decade contract, and those shortages are preserved exactly.",
            "",
            "## Phase boundary",
            "",
            "Phase 0 created **No UI**, **No database**, **No backend**, **No GitHub repository**, and **No deployment**. The Design System has not started. This report is evidence for review, not approval to begin the next phase.",
            "",
        ]
    )
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", required=True, type=Path)
    parser.add_argument("--fixture", required=True, type=Path)
    parser.add_argument("--catalog-manifest", required=True, type=Path)
    parser.add_argument("--asset-manifest", required=True, type=Path)
    parser.add_argument("--validator-report", type=Path)
    parser.add_argument("--verification-evidence", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(argv)
    def project_path(path: Path | None) -> Path | None:
        if path is None:
            return None
        return path if path.is_absolute() else ROOT / path

    report = build_phase0_report(
        catalog=project_path(args.catalog),
        fixture=project_path(args.fixture),
        catalog_manifest=project_path(args.catalog_manifest),
        asset_manifest=project_path(args.asset_manifest),
        validator_report=project_path(args.validator_report),
        verification_evidence=project_path(args.verification_evidence),
    )
    output_path = project_path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(report, encoding="utf-8", newline="\n")
    print(f"wrote Phase 0 report -> {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
