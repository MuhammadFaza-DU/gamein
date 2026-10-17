"""Project-local scratch helpers for Phase 0 tests."""

from __future__ import annotations

from contextlib import contextmanager
import os
from pathlib import Path
import shutil
import uuid


PROJECT_ROOT = Path(__file__).resolve().parents[2]


@contextmanager
def project_scratch(label: str):
    base = PROJECT_ROOT / ".cache" / "phase0-tests"
    path = base / f"{label}-{uuid.uuid4().hex}"
    path.mkdir(parents=True, exist_ok=False)
    try:
        yield path
    finally:
        shutil.rmtree(path, ignore_errors=True)


def subprocess_environment(scratch: Path) -> dict[str, str]:
    process_temp = scratch / "process-temp"
    process_temp.mkdir(parents=True, exist_ok=True)
    environment = os.environ.copy()
    environment["TEMP"] = str(process_temp)
    environment["TMP"] = str(process_temp)
    environment["TMPDIR"] = str(process_temp)
    environment["PYTHONDONTWRITEBYTECODE"] = "1"
    return environment
