"""Data contract and validation helpers for the game catalog.

The contract deliberately keeps normalization separate from validation.  A
missing optional array is normalized to an empty list for consumers, while
the validator report still records whether the source omitted the key.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import asdict, dataclass
from datetime import date
import copy
import re
from typing import Any, Mapping, Sequence
from urllib.parse import urlparse


ARRAY_FIELDS = (
    "genres",
    "themes",
    "developers",
    "publishers",
    "platforms",
    "series",
)
REQUIRED_FIELDS = ("id", "name", "slug", "year", "description", "firstRelease")
COUNTED_FIELDS = REQUIRED_FIELDS + ARRAY_FIELDS + ("steamAppId", "sources")
_QID_RE = re.compile(r"^Q\d+$")
_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


@dataclass(frozen=True)
class ValidationReport:
    """The stable summary returned by :func:`validate_catalog`."""

    record_count: int
    errors: list[str]
    duplicate_ids: list[str]
    duplicate_slugs: list[str]
    field_counts: dict[str, dict[str, int]]

    @property
    def is_valid(self) -> bool:
        return not self.errors and not self.duplicate_ids and not self.duplicate_slugs

    def to_dict(self) -> dict[str, Any]:
        return asdict(self) | {"valid": self.is_valid}


def normalize_record(record: Mapping[str, Any]) -> dict[str, Any]:
    """Return a deep-copied record with all catalog arrays present.

    No display values are invented.  In particular, absent scalar values stay
    absent so callers can distinguish an invalid source record from a value
    that was intentionally supplied.
    """

    normalized = copy.deepcopy(dict(record))
    for field in ARRAY_FIELDS:
        if field not in normalized:
            normalized[field] = []
    return normalized


def _is_iso_date(value: Any) -> bool:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def _valid_source(source: Any, index: int) -> list[str]:
    errors: list[str] = []
    prefix = f"sources[{index}]"
    if not isinstance(source, Mapping):
        return [f"{prefix} must be an object"]

    kind = source.get("kind")
    if not isinstance(kind, str) or not kind.strip():
        errors.append(f"{prefix}.kind must be a non-empty string")

    identifier = source.get("id")
    has_identifier = isinstance(identifier, str) and bool(identifier.strip())
    url = source.get("url")
    parsed = urlparse(url) if isinstance(url, str) else None
    has_url = bool(parsed and parsed.scheme in {"http", "https"} and parsed.netloc)
    if not has_identifier and not has_url:
        errors.append(f"{prefix} must have a valid id or http(s) url")

    if not _is_iso_date(source.get("retrievedAt")):
        errors.append(f"{prefix}.retrievedAt must be an ISO date (YYYY-MM-DD)")
    return errors


def validate_record(record: Mapping[str, Any], require_sources: bool = False) -> list[str]:
    """Return human-readable contract errors for one record."""

    if not isinstance(record, Mapping):
        return ["record must be an object"]

    errors: list[str] = []
    for field in REQUIRED_FIELDS:
        if field not in record:
            errors.append(f"missing required field: {field}")

    for field in ("id", "name", "slug", "description"):
        if field in record and (not isinstance(record[field], str) or not record[field].strip()):
            errors.append(f"{field} must be a non-empty string")

    if "id" in record and isinstance(record["id"], str) and not _QID_RE.fullmatch(record["id"]):
        errors.append("id must be a Wikidata identifier such as Q123")

    if "slug" in record and isinstance(record["slug"], str):
        if record["slug"] != record["slug"].lower() or not _SLUG_RE.fullmatch(record["slug"]):
            errors.append("slug must be lowercase kebab-case")

    if "year" in record:
        year = record["year"]
        if isinstance(year, bool) or not isinstance(year, int) or not 1800 <= year <= 2100:
            errors.append("year must be an integer between 1800 and 2100")

    if "firstRelease" in record:
        first_release = record["firstRelease"]
        if first_release is not None and not _is_iso_date(first_release):
            errors.append("firstRelease must be an ISO date or null")

    for field in ARRAY_FIELDS:
        if field in record:
            value = record[field]
            if not isinstance(value, list):
                errors.append(f"{field} must be a list")
            elif any(not isinstance(item, str) or not item.strip() for item in value):
                errors.append(f"{field} must contain non-empty strings")

    if "steamAppId" in record:
        steam_id = record["steamAppId"]
        if isinstance(steam_id, bool) or not isinstance(steam_id, int) or steam_id < 0:
            errors.append("steamAppId must be a non-negative integer")

    if require_sources:
        sources = record.get("sources")
        if not isinstance(sources, list) or not sources:
            errors.append("sources must be a non-empty list when required")
        else:
            for index, source in enumerate(sources):
                errors.extend(_valid_source(source, index))
    elif "sources" in record and not isinstance(record["sources"], list):
        errors.append("sources must be a list")

    return errors


def _field_counts(records: Sequence[Mapping[str, Any]]) -> dict[str, dict[str, int]]:
    counts = {
        field: {"present": 0, "missing": 0, "empty": 0, "invalid": 0}
        for field in COUNTED_FIELDS
    }
    for record in records:
        for field in COUNTED_FIELDS:
            if field not in record:
                counts[field]["missing"] += 1
                continue
            counts[field]["present"] += 1
            value = record[field]
            if value is None or value == "" or value == []:
                counts[field]["empty"] += 1
            if field in ARRAY_FIELDS and not isinstance(value, list):
                counts[field]["invalid"] += 1
            if field == "sources" and not isinstance(value, list):
                counts[field]["invalid"] += 1
    return counts


def validate_catalog(
    records: Sequence[Mapping[str, Any]], require_sources: bool = False
) -> ValidationReport:
    """Validate a catalog without modifying the input sequence."""

    errors: list[str] = []
    ids: list[str] = []
    slugs: list[str] = []
    for index, record in enumerate(records):
        record_errors = validate_record(record, require_sources=require_sources)
        errors.extend(f"record {index}: {error}" for error in record_errors)
        if isinstance(record, Mapping):
            if isinstance(record.get("id"), str):
                ids.append(record["id"])
            if isinstance(record.get("slug"), str):
                slugs.append(record["slug"])

    duplicate_ids = sorted(key for key, count in Counter(ids).items() if count > 1)
    duplicate_slugs = sorted(key for key, count in Counter(slugs).items() if count > 1)
    if duplicate_ids:
        errors.append("duplicate ids: " + ", ".join(duplicate_ids))
    if duplicate_slugs:
        errors.append("duplicate slugs: " + ", ".join(duplicate_slugs))

    return ValidationReport(
        record_count=len(records),
        errors=errors,
        duplicate_ids=duplicate_ids,
        duplicate_slugs=duplicate_slugs,
        field_counts=_field_counts(records),
    )
