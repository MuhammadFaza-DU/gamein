"""Provenance entries that never claim a retrieval that did not happen.

The catalog contract requires every record to carry `sources` (PRD §316).  A
source entry is only useful if `retrievedAt` and `retrievalMode` describe what
actually happened, so the two are built together here instead of being stamped
separately by callers.
"""

from __future__ import annotations

from typing import Any, Mapping, Sequence

RETRIEVAL_LIVE = "live"
RETRIEVAL_SNAPSHOT = "offline-snapshot"

WIKIDATA_LICENSE = "CC0"
WIKIPEDIA_LICENSE = "CC BY-SA 4.0"

_SNAPSHOT_NOTE = "Source was not live re-fetched during this run."


def wikidata_source(qid: str, retrieved_at: str, *, live: bool) -> dict[str, Any]:
    """Provenance for a Wikidata entity used as the metadata backbone."""

    source: dict[str, Any] = {
        "kind": "wikidata",
        "id": qid,
        "url": f"https://www.wikidata.org/wiki/{qid}",
        "retrievedAt": retrieved_at,
        "retrievalMode": RETRIEVAL_LIVE if live else RETRIEVAL_SNAPSHOT,
        "license": WIKIDATA_LICENSE,
    }
    if not live:
        source["note"] = _SNAPSHOT_NOTE
    return source


def wikipedia_source(
    title: str,
    lang: str,
    url: str,
    retrieved_at: str,
    *,
    live: bool,
) -> dict[str, Any]:
    """Provenance for a Wikipedia article whose text is quoted verbatim."""

    source: dict[str, Any] = {
        "kind": "wikipedia",
        "id": title,
        "url": url,
        "lang": lang,
        "retrievedAt": retrieved_at,
        "retrievalMode": RETRIEVAL_LIVE if live else RETRIEVAL_SNAPSHOT,
        "license": WIKIPEDIA_LICENSE,
    }
    if not live:
        source["note"] = _SNAPSHOT_NOTE
    return source


def attach_sources(record: Mapping[str, Any], sources: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    """Return a copy of `record` carrying exactly `sources`.

    The input record and the input list are left untouched so callers can keep
    reusing the original dataset while building a candidate.
    """

    updated = dict(record)
    updated["sources"] = [dict(source) for source in sources]
    return updated
