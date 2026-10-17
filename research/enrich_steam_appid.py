"""Enrich catalog records with Steam App IDs from Wikidata property P1733."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import urllib.parse
import urllib.request
from typing import Any, Mapping, Sequence


ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; catalog enrichment)"


def sparql(query: str, retries: int = 3) -> dict[str, Any] | None:
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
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
            with urllib.request.urlopen(request, timeout=180) as response:
                return json.loads(response.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            print(f"  attempt {attempt + 1} failed: {exc}")
    return None


def fetch_steam_ids(qids: Sequence[str], query_runner=None) -> dict[str, int]:
    query_runner = query_runner or sparql
    if not qids:
        return {}
    values = " ".join(f"wd:{qid}" for qid in qids)
    result = query_runner(
        "SELECT ?g ?steam WHERE { "
        f"VALUES ?g {{ {values} }} "
        "?g wdt:P1733 ?steam . }"
    )
    if result is None:
        raise RuntimeError("SPARQL failed; dataset left untouched")
    return {
        binding["g"]["value"].rsplit("/", 1)[-1]: int(binding["steam"]["value"])
        for binding in result["results"]["bindings"]
    }


def enrich_games(
    games: Sequence[Mapping[str, Any]],
    steam_lookup: Mapping[str, int] | None = None,
    query_runner=None,
) -> list[dict[str, Any]]:
    enriched = [dict(game) for game in games]
    lookup = dict(steam_lookup) if steam_lookup is not None else fetch_steam_ids(
        [game["id"] for game in enriched], query_runner=query_runner
    )
    for game in enriched:
        if game["id"] in lookup:
            game["steamAppId"] = int(lookup[game["id"]])
    return enriched


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("catalog JSON must contain a list")
    return payload


def enrich_catalog(
    input_path: Path,
    output_path: Path,
    steam_lookup: Mapping[str, int] | None = None,
    query_runner=None,
) -> list[dict[str, Any]]:
    enriched = enrich_games(_load(Path(input_path)), steam_lookup=steam_lookup, query_runner=query_runner)
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(enriched, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return enriched


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path, default=ROOT / "data" / "games.json")
    parser.add_argument("output_positional", nargs="?", type=Path)
    parser.add_argument("--output", type=Path, help="explicit output JSON path")
    parser.add_argument(
        "--in-place",
        action="store_true",
        help="explicitly allow replacing the input file after a successful stage",
    )
    args = parser.parse_args(argv)
    input_path = args.input if args.input.is_absolute() else ROOT / args.input
    explicit_output = args.output or args.output_positional
    if args.output is not None and args.output_positional is not None:
        parser.error("provide the output path once")
    if args.in_place and explicit_output is not None:
        parser.error("choose either --output or --in-place, not both")
    if not args.in_place and explicit_output is None:
        parser.error("an explicit output path is required; use --output or explicit --in-place")
    output = input_path if args.in_place else explicit_output
    output_path = output if output.is_absolute() else ROOT / output
    games = enrich_catalog(input_path, output_path)
    with_id = sum("steamAppId" in game for game in games)
    print(f"games total        : {len(games)}")
    print(f"with steamAppId    : {with_id} ({with_id * 100 // len(games)}%)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


enrich_steam_appid = enrich_catalog
