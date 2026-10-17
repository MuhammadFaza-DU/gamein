"""Validate a catalog JSON file from any working directory."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.data_contract import ValidationReport, validate_catalog  # noqa: E402


def load_records(input_path: Path) -> list[dict[str, Any]]:
    with input_path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("catalog JSON must contain a list of records")
    return payload


def project_path(path: Path) -> Path:
    """Resolve relative CLI paths from the repository, not the caller cwd."""

    return path if path.is_absolute() else ROOT / path


def format_report(report: ValidationReport, input_path: Path) -> str:
    status = "PASS" if report.is_valid else "FAIL"
    lines = [
        "# Dataset Validation Report",
        "",
        f"- Status: **{status}**",
        f"- Input: `{input_path}`",
        f"- Records: **{report.record_count}**",
        f"- Unique IDs: **{report.record_count - len(report.duplicate_ids)}** (duplicates: {len(report.duplicate_ids)})",
        f"- Unique slugs: **{report.record_count - len(report.duplicate_slugs)}** (duplicates: {len(report.duplicate_slugs)})",
        "",
        "## Field coverage",
        "",
        "| Field | Present | Missing | Empty | Invalid |",
        "|---|---:|---:|---:|---:|",
    ]
    for field, counts in report.field_counts.items():
        lines.append(
            f"| `{field}` | {counts['present']} | {counts['missing']} | "
            f"{counts['empty']} | {counts['invalid']} |"
        )
    lines.extend(["", "## Errors", ""])
    if report.errors:
        lines.extend(f"- {error}" for error in report.errors)
    else:
        lines.append("None.")
    lines.append("")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--require-sources", action="store_true")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args(argv)

    try:
        input_path = project_path(args.input)
        report_path = project_path(args.report) if args.report else None
        records = load_records(input_path)
        report = validate_catalog(records, require_sources=args.require_sources)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"Validation input error: {exc}", file=sys.stderr)
        return 1

    markdown = format_report(report, input_path)
    if report_path:
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(markdown, encoding="utf-8", newline="\n")
    print(markdown, end="")
    return 0 if report.is_valid else 1


if __name__ == "__main__":
    raise SystemExit(main())
