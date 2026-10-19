"""Small JSON helpers shared by the research pipeline.

Two problems are solved here once instead of in every caller:

* A half-written JSON file is worse than no file: the next run reads it as
  empty and silently produces a dataset with no summaries.  Writes therefore go
  to a temporary file in the same directory and are moved into place atomically.
* PowerShell 5.1 and Notepad write UTF-8 with a BOM by default.  Reading with
  ``utf-8`` then fails, and callers that swallow the error lose the whole cache.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
import tempfile
from typing import Any


def read_json(path: Path, default: Any = None) -> Any:
    """Read UTF-8 JSON, tolerating a byte-order mark."""

    path = Path(path)
    if not path.exists():
        return default
    with path.open(encoding="utf-8-sig") as handle:
        return json.load(handle)


def write_json_atomic(path: Path, value: Any, *, indent: int = 1) -> None:
    """Write JSON so that readers never observe a partial file."""

    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(
        prefix=f".{path.name}.", suffix=".tmp", dir=path.parent
    )
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(value, handle, ensure_ascii=False, indent=indent)
            handle.write("\n")
        os.replace(temporary, path)
    except Exception:
        try:
            os.unlink(temporary)
        except FileNotFoundError:
            pass
        raise
