"""Fetch a catalog of real video games from Wikidata (license: CC0).

The public functions keep network access isolated behind ``query_runner`` so
the rest of the research pipeline can be exercised with local fixtures.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
import time
import urllib.parse
import urllib.request
from typing import Any, Callable, Iterable, Mapping


ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; wikidata catalog build)"


def sparql(query: str, retries: int = 3) -> dict[str, Any]:
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    last: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(
                ENDPOINT,
                data=data,
                headers={
                    "Accept": "application/sparql-results+json",
                    "User-Agent": UA,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.loads(response.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            last = exc
            print(f"    attempt {attempt + 1} failed: {exc}", flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"SPARQL failed after {retries} attempts: {last}")


def rows(result: Mapping[str, Any]) -> Iterable[dict[str, str]]:
    for binding in result["results"]["bindings"]:
        yield {key: value["value"] for key, value in binding.items()}


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


def _write_json(records: list[dict[str, Any]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(records, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8",
    )


def fetch_games(
    count: int,
    output_path: Path,
    query_runner: Callable[[str], dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Fetch and write raw Wikidata records to an explicit path."""

    query_runner = query_runner or sparql
    if count < 1:
        raise ValueError("count must be at least 1")
    print(f"[1/7] resolving top {count} video games by sitelinks ...", flush=True)
    started = time.time()
    top = query_runner(
        "SELECT ?game WHERE { ?game wdt:P31 wd:Q7889 ; wikibase:sitelinks ?links . } "
        f"ORDER BY DESC(?links) LIMIT {count}"
    )
    qids = [qid(row["game"]) for row in rows(top)]
    print(f"      got {len(qids)} games in {time.time() - started:.1f}s", flush=True)
    if not qids:
        raise ValueError("Wikidata returned no games")

    values = " ".join(f"wd:{value}" for value in qids)
    queries = {
        "core": (
            "SELECT ?game ?gameLabel ?gameDescription ?date WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P577 ?date . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
        "genres": (
            "SELECT ?game ?genreLabel WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P136 ?genre . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
        "developers": (
            "SELECT ?game ?devLabel WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P178 ?dev . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
        "publishers": (
            "SELECT ?game ?pubLabel WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P123 ?pub . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
        "platforms": (
            "SELECT ?game ?platLabel WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P400 ?plat . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
        "series": (
            "SELECT ?game ?seriesLabel WHERE { "
            f"VALUES ?game {{ {values} }} "
            "?game wdt:P179 ?series . "
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,id,mul". } }'
        ),
    }
    games: dict[str, dict[str, Any]] = {value: {"id": value} for value in qids}
    labels = {
        "genres": "genreLabel",
        "developers": "devLabel",
        "publishers": "pubLabel",
        "platforms": "platLabel",
        "series": "seriesLabel",
    }
    for step, (name, query) in enumerate(queries.items(), start=2):
        print(f"[{step}/7] fetching {name} ...", flush=True)
        started = time.time()
        result = query_runner(query)
        row_count = 0
        for row in rows(result):
            game = games.setdefault(qid(row["game"]), {"id": qid(row["game"])})
            row_count += 1
            if name == "core":
                if row.get("gameLabel"):
                    game.setdefault("name", row["gameLabel"])
                if row.get("gameDescription"):
                    game.setdefault("description", row["gameDescription"])
                if row.get("date"):
                    game.setdefault("releaseDates", []).append(row["date"])
            else:
                label = row.get(labels[name])
                if label:
                    values_for_field = game.setdefault(name, [])
                    if label not in values_for_field:
                        values_for_field.append(label)
        print(f"      {row_count} rows in {time.time() - started:.1f}s", flush=True)

    output: list[dict[str, Any]] = []
    for game in games.values():
        dates = sorted(game.pop("releaseDates", []))
        if dates:
            game["firstRelease"] = dates[0][:10]
            game["year"] = int(dates[0][:4])
        game["source"] = "wikidata"
        output.append(game)
    output.sort(key=lambda game: (game.get("year", 9999), game.get("name", "")))
    _write_json(output, output_path)
    print(f"\nwrote {output_path}: {len(output)} games")
    return output


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("count", nargs="?", type=int, default=400)
    parser.add_argument("output", nargs="?", type=Path, default=ROOT / "wd_games.json")
    args = parser.parse_args(argv)
    fetch_games(args.count, args.output)
    return 0


fetch_wikidata = fetch_games


if __name__ == "__main__":
    raise SystemExit(main())
