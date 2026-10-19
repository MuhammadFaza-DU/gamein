"""Apply curated genre and year corrections on top of the frozen baseline.

``data/games.json`` is the untouched Wikidata-derived baseline: it is never
edited, so every number recorded against its hash stays reproducible.  Two
reviewed files under ``research/corrections/`` describe the deltas:

* ``genres.json`` fills the 40 records whose P136 genre is missing.
* ``years.json`` fixes records whose ``description`` contradicted ``year``.

This module applies those deltas into a separate file and refuses to write
anything unless the result is internally consistent:

* every record has at least one canonical genre;
* when ``description`` names a year, the first one equals ``year`` (a
  description without a year is allowed: 54 baseline records have none);
* ``year`` equals the year of ``firstRelease`` when ``firstRelease`` is set.

The output is a *new* file; the input is read-only, exactly like the readiness
stage.
"""

from __future__ import annotations

import argparse
import copy
import json
import re
import sys
from pathlib import Path
from typing import Any, Mapping, Sequence

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.clean_wikidata import CANONICAL_GENRES  # noqa: E402
from research.jsonio import read_json, write_json_atomic  # noqa: E402

YEAR_IN_TEXT = re.compile(r"\b(?:1[89]|20)\d{2}\b")
ACTIONS = ("align-description", "fix-year")


def load_corrections(directory: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    """Load and shape-check both correction files."""

    directory = Path(directory)
    genres_payload = read_json(directory / "genres.json")
    years_payload = read_json(directory / "years.json")
    if not isinstance(genres_payload, Mapping) or not isinstance(genres_payload.get("corrections"), Mapping):
        raise ValueError(f"genre corrections must contain a 'corrections' object: {directory / 'genres.json'}")
    if not isinstance(years_payload, Mapping) or not isinstance(years_payload.get("corrections"), Mapping):
        raise ValueError(f"year corrections must contain a 'corrections' object: {directory / 'years.json'}")
    return dict(genres_payload["corrections"]), dict(years_payload["corrections"])


def _description_years(text: str) -> list[int]:
    return [int(match.group(0)) for match in YEAR_IN_TEXT.finditer(text or "")]


def validate_corrected(records: Sequence[Mapping[str, Any]]) -> None:
    """Refuse a corrected catalog that is not internally consistent.

    Only the *first* year in a description is checked: it is the conventional
    "YYYY video game" claim about the record.  Later years are legitimate when
    they describe a range or a related game ("2005 additional level for the
    2004 video game Half-Life 2", "2010 to 2015", "2018-2019 episodic").
    """

    problems: list[str] = []
    for record in records:
        qid = str(record.get("id", ""))
        genres = record.get("genres") or []
        if not genres:
            problems.append(f"{qid}: no genre")
        unknown = [genre for genre in genres if genre not in CANONICAL_GENRES]
        if unknown:
            problems.append(f"{qid}: unknown genre(s) {unknown}")
        year = record.get("year")
        if not isinstance(year, int) or isinstance(year, bool):
            problems.append(f"{qid}: year is not an integer")
            continue
        years = _description_years(str(record.get("description") or ""))
        if years and years[0] != year:
            problems.append(f"{qid}: description starts with {years[0]}, year is {year}")
        first_release = record.get("firstRelease")
        if first_release is not None:
            try:
                release_year = int(str(first_release)[:4])
            except ValueError:
                problems.append(f"{qid}: firstRelease is not an ISO date: {first_release!r}")
                continue
            if release_year != year:
                problems.append(f"{qid}: firstRelease year {release_year} != year {year}")
    if problems:
        raise ValueError(
            "corrected catalog is inconsistent; nothing was written:\n" + "\n".join(problems[:20])
        )


def apply_corrections(
    records: Sequence[Mapping[str, Any]],
    genre_corrections: Mapping[str, Any],
    year_corrections: Mapping[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, int]]:
    """Return (corrected records, stats); the input list is never mutated."""

    corrected = [copy.deepcopy(dict(record)) for record in records]
    by_id = {str(record.get("id", "")): record for record in corrected}

    unknown = (set(genre_corrections) | set(year_corrections)) - set(by_id)
    if unknown:
        raise ValueError(f"corrections reference unknown records: {sorted(unknown)}")

    for qid, entry in genre_corrections.items():
        genres = list(entry.get("genres") or [])
        if not genres:
            raise ValueError(f"{qid}: a genre correction must list at least one genre")
        if len(set(genres)) != len(genres):
            raise ValueError(f"{qid}: duplicate genres in {genres}")
        invalid = [genre for genre in genres if genre not in CANONICAL_GENRES]
        if invalid:
            raise ValueError(
                f"{qid}: unknown genre(s) {invalid}; use one of {sorted(CANONICAL_GENRES)}"
            )
        if by_id[qid].get("genres"):
            raise ValueError(f"{qid}: genre corrections only fill records without genres")
        by_id[qid]["genres"] = genres

    for qid, entry in year_corrections.items():
        action = entry.get("action")
        description = entry.get("description")
        record = by_id[qid]
        if action not in ACTIONS:
            raise ValueError(f"{qid}: unknown action {action!r}; expected one of {ACTIONS}")
        if not isinstance(description, str) or not description.strip():
            raise ValueError(f"{qid}: a year correction needs an explicit description")
        if action == "fix-year":
            new_year = entry.get("year")
            if not isinstance(new_year, int) or isinstance(new_year, bool):
                raise ValueError(f"{qid}: fix-year needs an integer year, got {new_year!r}")
            record["year"] = new_year
            # The exact release date was not re-verified, so it must not stay
            # attached to a year that turned out to be wrong.
            record["firstRelease"] = None
        record["description"] = description.strip()

    validate_corrected(corrected)
    stats = {
        "records": len(corrected),
        "genres_applied": len(genre_corrections),
        "years_applied": len(year_corrections),
    }
    return corrected, stats


def run(input_path: Path, output_path: Path, corrections_dir: Path) -> dict[str, int]:
    input_path = Path(input_path)
    output_path = Path(output_path)
    if input_path.resolve() == output_path.resolve():
        raise ValueError("the corrected catalog must be a different file from the baseline")
    payload = read_json(input_path)
    if not isinstance(payload, list):
        raise ValueError(f"baseline must contain a JSON list: {input_path}")
    genre_corrections, year_corrections = load_corrections(corrections_dir)
    corrected, stats = apply_corrections(payload, genre_corrections, year_corrections)
    write_json_atomic(output_path, corrected)
    return stats


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--corrections", default=ROOT / "research" / "corrections", type=Path)
    args = parser.parse_args(argv)
    try:
        stats = run(args.input, args.output, args.corrections)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"corrections failed: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
