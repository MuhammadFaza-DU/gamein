"""Fix slug collisions and genre/theme overlaps in an explicit JSON path."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from collections import Counter
from typing import Any, Mapping, Sequence


ROOT = Path(__file__).resolve().parents[1]


def fix_games(games: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    fixed = [dict(game) for game in games]
    for game in fixed:
        genres = set(game.get("genres", []))
        game["themes"] = [theme for theme in game.get("themes", []) if theme not in genres]

    seen = Counter(game["slug"] for game in fixed)
    for game in fixed:
        if seen[game["slug"]] > 1:
            game["slug"] = f"{game['slug']}-{game['id'].lower()}"

    slugs = Counter(game["slug"] for game in fixed)
    if len(slugs) != len(fixed):
        raise ValueError("slug uniqueness still violated")
    return fixed


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("catalog JSON must contain a list")
    return payload


def fix_dataset(input_path: Path, output_path: Path) -> list[dict[str, Any]]:
    fixed = fix_games(_load(Path(input_path)))
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(fixed, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return fixed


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
    games = fix_dataset(input_path, output_path)
    print(f"games                : {len(games)}")
    print(f"unique slugs         : {len({game['slug'] for game in games})}/{len(games)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
