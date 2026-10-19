"""Copy enrichment output into the MVP fixture without hand-editing JSON.

The fixture is the dataset the Front End builds against before Catalog v1.  Its
records must stay identical to the curated baseline except for the fields that
only the enrichment stage can produce: per-language ``summaries`` and the honest
``sources`` list (including ``retrievalMode``).

Hand-editing those fields would let the fixture drift from the real dataset
without any test noticing, so this script copies them mechanically and refuses
anything that does not look like Wikipedia text under CC BY-SA 4.0.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
from typing import Any, Mapping, Sequence

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.jsonio import read_json, write_json_atomic  # noqa: E402
from research.provenance import WIKIPEDIA_LICENSE  # noqa: E402

WIKIPEDIA_URL_PREFIXES = ("https://en.wikipedia.org/", "https://id.wikipedia.org/")

# Fields copied from the dataset; every other fixture field is left untouched.
COPIED_FIELDS = ("summaries", "sources")


def _clean_summary(record_id: str, lang: str, bundle: Mapping[str, Any]) -> dict[str, Any]:
    """Return a fixture-safe copy of one language bundle, or raise."""

    if not isinstance(bundle, Mapping):
        raise ValueError(f"{record_id}: summary for '{lang}' is not an object")

    text = str(bundle.get("text") or "")
    if not text.strip():
        raise ValueError(f"{record_id}: summary for '{lang}' is empty")

    truncated = bundle.get("truncated")
    if not isinstance(truncated, bool):
        raise ValueError(f"{record_id}: summary for '{lang}' has no boolean 'truncated' flag")

    source = bundle.get("source")
    if not isinstance(source, Mapping):
        raise ValueError(f"{record_id}: summary for '{lang}' has no source object")

    if source.get("license") != WIKIPEDIA_LICENSE:
        raise ValueError(
            f"{record_id}: summary for '{lang}' is licensed "
            f"{source.get('license')!r}, expected {WIKIPEDIA_LICENSE!r}"
        )

    url = str(source.get("url") or "")
    if not url.startswith(WIKIPEDIA_URL_PREFIXES):
        raise ValueError(f"{record_id}: summary for '{lang}' points outside Wikipedia: {url!r}")

    if source.get("lang") != lang:
        raise ValueError(
            f"{record_id}: summary key '{lang}' disagrees with source lang {source.get('lang')!r}"
        )

    for key in ("title", "url", "lang", "license", "retrievedAt"):
        if not source.get(key):
            raise ValueError(f"{record_id}: summary source for '{lang}' is missing '{key}'")

    return {
        "text": text,
        "truncated": truncated,
        "source": {key: source[key] for key in ("title", "url", "lang", "license", "retrievedAt")},
    }


def export_fixture(
    fixture: Sequence[Mapping[str, Any]],
    enriched: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Return the fixture with summaries and sources copied from `enriched`."""

    by_id = {str(record.get("id", "")): record for record in enriched}
    exported: list[dict[str, Any]] = []

    for record in fixture:
        record_id = str(record.get("id", ""))
        source_record = by_id.get(record_id)
        if source_record is None:
            raise ValueError(f"fixture record {record_id} is missing from the dataset")

        updated = dict(record)

        raw_summaries = source_record.get("summaries") or {}
        if not isinstance(raw_summaries, Mapping):
            raise ValueError(f"{record_id}: 'summaries' in the dataset is not an object")
        summaries = {
            lang: _clean_summary(record_id, lang, bundle)
            for lang, bundle in raw_summaries.items()
        }
        if summaries:
            updated["summaries"] = summaries
        else:
            updated.pop("summaries", None)

        sources = source_record.get("sources")
        if not isinstance(sources, list) or not sources:
            raise ValueError(f"{record_id}: the dataset record has no sources")
        updated["sources"] = [dict(source) for source in sources]

        exported.append(updated)

    if len(exported) != len(fixture):
        raise ValueError("fixture record count changed during export")
    return exported


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fixture", required=True, type=Path)
    parser.add_argument("--dataset", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(argv)

    fixture = read_json(args.fixture)
    dataset = read_json(args.dataset)
    if not isinstance(fixture, list) or not isinstance(dataset, list):
        raise SystemExit("both --fixture and --dataset must contain a JSON array")

    exported = export_fixture(fixture, dataset)
    write_json_atomic(args.output, exported, indent=2)

    with_summary = sum(1 for record in exported if record.get("summaries"))
    langs = sorted({lang for record in exported for lang in (record.get("summaries") or {})})
    print(
        json.dumps(
            {
                "records": len(exported),
                "with_summaries": with_summary,
                "languages": langs,
                "output": str(args.output),
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
