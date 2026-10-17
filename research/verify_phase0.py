"""Run the complete offline Phase 0 artifact check with hash evidence."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any
import uuid


ROOT = Path(__file__).resolve().parents[1]


def _project_scratch_root(scratch_root: Path | None) -> Path:
    """Return a verifier scratch root that is always inside the project."""

    root = (scratch_root or ROOT / ".cache" / "phase0-verification") / (
        f"run-{uuid.uuid4().hex}"
    )
    resolved_root = root.resolve(strict=False)
    try:
        resolved_root.relative_to(ROOT.resolve(strict=False))
    except ValueError as exc:
        raise ValueError("verification scratch must stay inside the project") from exc
    return resolved_root


def _verification_environment(scratch: Path) -> dict[str, str]:
    process_temp = scratch / "process-temp"
    process_temp.mkdir(parents=True, exist_ok=True)
    environment = os.environ.copy()
    environment["TEMP"] = str(process_temp)
    environment["TMP"] = str(process_temp)
    environment["TMPDIR"] = str(process_temp)
    environment["PYTHONDONTWRITEBYTECODE"] = "1"
    return environment


def _project_path(path: Path) -> Path:
    return path if path.is_absolute() else ROOT / path


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify_phase0(
    *,
    catalog: Path,
    fixture: Path,
    catalog_manifest: Path,
    asset_manifest: Path,
    evidence_output: Path,
    scratch_root: Path | None = None,
) -> dict[str, Any]:
    """Run all artifact checks in project-local scratch and record evidence.

    The checked-in fixture and manifests are read-only inputs. Generated
    validator, asset, and report outputs are written under a project-local
    scratch folder, so this verifier cannot rewrite the dataset or committed
    artifacts, and it does not write outside the project.
    """

    catalog = _project_path(Path(catalog))
    fixture = _project_path(Path(fixture))
    catalog_manifest = _project_path(Path(catalog_manifest))
    asset_manifest = _project_path(Path(asset_manifest))
    evidence_output = _project_path(Path(evidence_output))
    evidence_output.parent.mkdir(parents=True, exist_ok=True)

    source_hash_before = _sha256(catalog)
    commands: list[dict[str, Any]] = []
    scratch = _project_scratch_root(Path(scratch_root) if scratch_root else None)
    scratch.mkdir(parents=True, exist_ok=False)
    try:
        command_list = [
            [
                sys.executable,
                "research/validate_dataset.py",
                "--input",
                str(catalog),
                "--report",
                str(scratch / "catalog-validation.md"),
            ],
            [
                sys.executable,
                "research/validate_dataset.py",
                "--input",
                str(fixture),
                "--require-sources",
                "--report",
                str(scratch / "fixture-validation.md"),
            ],
            [
                sys.executable,
                "research/build_asset_manifest.py",
                "--input",
                str(fixture),
                "--output",
                str(scratch / "assets.json"),
            ],
            [
                sys.executable,
                "research/report_phase0.py",
                "--catalog",
                str(catalog),
                "--fixture",
                str(fixture),
                "--catalog-manifest",
                str(catalog_manifest),
                "--asset-manifest",
                str(asset_manifest),
                "--validator-report",
                str(scratch / "catalog-validation.md"),
                "--output",
                str(scratch / "phase-0-data-report.md"),
            ],
        ]
        for command in command_list:
            completed = subprocess.run(
                command,
                cwd=ROOT,
                capture_output=True,
                text=True,
                check=False,
                env=_verification_environment(scratch),
            )
            commands.append(
                {
                    "command": subprocess.list2cmdline(command),
                    "returncode": completed.returncode,
                    "stdout": completed.stdout,
                    "stderr": completed.stderr,
                }
            )
            if completed.returncode != 0:
                break
    finally:
        shutil.rmtree(scratch, ignore_errors=True)

    source_hash_after = _sha256(catalog)
    evidence = {
        "schemaVersion": "phase0.verification.v1",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sourcePath": str(catalog),
        "sourceHashBefore": source_hash_before,
        "sourceHashAfter": source_hash_after,
        "catalogUnchanged": source_hash_before == source_hash_after,
        "commands": commands,
        "allCommandsPassed": bool(commands) and all(
            command["returncode"] == 0 for command in commands
        ),
    }
    evidence_output.write_text(
        json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    if not evidence["catalogUnchanged"] or not evidence["allCommandsPassed"]:
        raise RuntimeError("Phase 0 verification failed; see evidence output")
    return evidence


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, default=Path("data/games.json"))
    parser.add_argument("--fixture", type=Path, default=Path("data/fixtures/catalog-21.json"))
    parser.add_argument("--catalog-manifest", type=Path, default=Path("data/manifests/catalog-21.json"))
    parser.add_argument("--asset-manifest", type=Path, default=Path("data/manifests/assets-catalog-21.json"))
    parser.add_argument(
        "--evidence-output",
        type=Path,
        default=Path("research/reports/phase-0-verification-evidence.json"),
    )
    args = parser.parse_args(argv)
    evidence = verify_phase0(
        catalog=args.catalog,
        fixture=args.fixture,
        catalog_manifest=args.catalog_manifest,
        asset_manifest=args.asset_manifest,
        evidence_output=args.evidence_output,
        scratch_root=ROOT / ".cache" / "phase0-verification",
    )
    print(json.dumps(evidence, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
