"""Apply evidence-backed corrections to a separate copy of the catalog."""
import argparse
from copy import deepcopy
from datetime import date
from pathlib import Path
from urllib.parse import unquote, urlsplit

from research.data_contract import validate_catalog
from research.jsonio import read_json, write_json_atomic

FIELDS = {"name", "developers", "publishers", "platforms", "themes", "series",
          "summary.id", "summary.en", "firstRelease"}


def _add_excerpt(row, change, lang):
    url = urlsplit(change["url"])
    title = change.get("title")
    excerpt = change.get("new")
    if (not title or url.netloc != f"{lang}.wikipedia.org"
            or unquote(url.path).replace("_", " ") != f"/wiki/{title}"
            or not isinstance(excerpt, dict) or set(excerpt) != {"text", "truncated"}
            or not isinstance(excerpt["text"], str) or not excerpt["text"].strip()
            or not isinstance(excerpt["truncated"], bool)
            or lang in row.get("summaries", {}) or change["old"] is not None):
        raise ValueError(f"Invalid excerpt for {row['id']}: {lang}")
    ref = dict(url=change["url"], lang=lang, license="CC BY-SA 4.0",
               retrievedAt=change.get("retrieved", change["checked"]))
    row.setdefault("summaries", {})[lang] = dict(excerpt, source=dict(ref, title=title))
    mode = {"live": "live", "snapshot": "offline-snapshot"}.get(change.get("mode"), "unknown")
    row["sources"].append(dict(ref, kind="wikipedia", id=title, retrievalMode=mode))


def apply_review(games: list[dict], changes: list[dict]) -> list[dict]:
    result = deepcopy(games)
    rows = {row["id"]: row for row in result}
    if len(rows) != len(result):
        raise ValueError("Duplicate source ID")
    touched = set()
    for change in changes:
        row = rows.get(change.get("id"))
        field = change.get("field")
        if row is None or field not in FIELDS:
            raise ValueError("Unknown ID or protected field")
        if "old" not in change or row.get(field) != change["old"]:
            raise ValueError(f"Unexpected baseline: {row['id']} {field}")
        key = row["id"], field
        if key in touched:
            raise ValueError(f"Duplicate change: {key}")
        touched.add(key)
        if not all(isinstance(change.get(key), str) and change[key].strip()
                   for key in ("url", "checked", "reason", "edition")):
            raise ValueError("Missing evidence")
        url = urlsplit(change["url"])
        checked = date.fromisoformat(change["checked"])
        if (url.scheme != "https" or not url.hostname or url.username
                or checked > date.today() or change.get("mode") not in (None, "live", "snapshot")
                or (change.get("mode") == "snapshot" and not change.get("retrieved"))
                or date.fromisoformat(change.get("retrieved", change["checked"])) > checked):
            raise ValueError("Invalid source or date")
        if field.startswith("summary."):
            _add_excerpt(row, change, field.split(".")[1])
            continue
        new = change.get("new")
        expected = str if field in {"name", "firstRelease"} else list
        if (not isinstance(new, expected) or not new
                or not all(isinstance(v, str) and v.strip() for v in ([new] if expected is str else new))):
            raise ValueError("Invalid replacement")
        if field == "firstRelease" and date.fromisoformat(new).year != row.get("year"):
            raise ValueError("Release date conflicts with catalog year")
        row[field] = deepcopy(new)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--review", type=Path, default=Path("research/corrections/editorial.json"))
    args = parser.parse_args()
    if args.input.resolve() == args.output.resolve():
        parser.error("Keep the input snapshot intact")
    corrected = apply_review(read_json(args.input), read_json(args.review))
    report = validate_catalog(corrected, require_sources=True)
    if not report.is_valid:
        raise ValueError(report.errors[:5])
    write_json_atomic(args.output, corrected)
