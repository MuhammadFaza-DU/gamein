"""Clean raw Wikidata catalog records into canonical catalog fields."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import time
import urllib.parse
import urllib.request
from typing import Any, Callable, Mapping, Sequence


ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; wikidata catalog build)"
QID_RE = re.compile(r"^Q\d+$")
FIELDS = ["name", "genres", "developers", "publishers", "platforms", "series"]

GENRE_MAP = [
    (("first-person shooter", "third-person shooter", "shooter", "shoot 'em up", "light gun shooter", "twin-stick shooter", "rail shooter", "bullet hell"), "Shooter"),
    (("action role-playing", "role-playing", "jrpg", "mmorpg", "tactical role-playing", "action rpg", "roguelike"), "RPG"),
    (("action-adventure",), "Action-Adventure"),
    (("metroidvania",), "Metroidvania"),
    (("platformer", "platform game"), "Platformer"),
    (("real-time strategy", "turn-based strategy", "strategy", "4x", "tower defense", "artillery"), "Strategy"),
    (("racing", "vehicular combat", "kart racing"), "Racing"),
    (("association football", "sports", "basketball", "baseball", "golf", "tennis", "cricket", "boxing", "skateboarding", "snowboarding", "american football", "ice hockey"), "Sports"),
    (("puzzle", "maze", "logic"), "Puzzle"),
    (("fighting", "beat 'em up"), "Fighting"),
    (("survival horror", "horror"), "Horror"),
    (("music", "rhythm"), "Rhythm"),
    (("sandbox", "construction and management", "city-building", "business simulation", "god game", "simulation", "flight simulator", "life simulation", "vehicle simulation", "management"), "Simulation"),
    (("stealth",), "Stealth"),
    (("massively multiplayer", "moba"), "MMO"),
    (("visual novel",), "Visual Novel"),
    (("point-and-click", "adventure", "interactive fiction", "text adventure"), "Adventure"),
    (("party", "mini-game", "trivia", "quiz"), "Party"),
    (("educational",), "Educational"),
    (("action", "hack and slash", "run and gun"), "Action"),
]

THEME_MAP = [
    (("science fiction", "cyberpunk", "space", "post-apocalyptic", "dystopian", "apocalyptic", "alien"), "Sci-Fi"),
    (("fantasy", "sword and sorcery", "mythology"), "Fantasy"),
    (("historical", "world war", "cold war", "medieval", "western"), "Historical"),
    (("horror", "zombie", "vampire", "lovecraftian"), "Horror"),
    (("war", "military"), "Military"),
    (("superhero", "comics"), "Superhero"),
    (("lgb", "sexual minority", "transgender"), "Inclusive"),
    (("racing", "sports"), "Sports"),
    (("comedy", "humour", "humor"), "Comedy"),
    (("mystery", "detective", "crime", "noir"), "Mystery"),
]
PREFERRED_LANGS = ("en", "id", "mul")
CANONICAL_GENRES = {canonical for _, canonical in GENRE_MAP}
CANONICAL_THEMES = {canonical for _, canonical in THEME_MAP}


def resolve_via_sparql(qids: set[str]) -> dict[str, str]:
    if not qids:
        return {}
    values = " ".join(f"wd:{value}" for value in sorted(qids))
    query = (
        "SELECT ?x ?l ?lang WHERE { "
        f"VALUES ?x {{ {values} }} "
        "?x rdfs:label ?l . BIND(lang(?l) AS ?lang) }"
    )
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    for attempt in range(3):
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
                payload = json.loads(response.read().decode("utf-8"))
            break
        except Exception as exc:  # noqa: BLE001
            print(f"    resolve attempt {attempt + 1} failed: {exc}", flush=True)
            time.sleep(5 * (attempt + 1))
    else:
        return {}

    best: dict[str, tuple[int, str]] = {}
    rank = {language: index for index, language in enumerate(PREFERRED_LANGS)}
    for binding in payload["results"]["bindings"]:
        x = binding["x"]["value"]
        label = binding["l"]["value"]
        language = binding.get("lang", {}).get("value", "")
        if language not in rank:
            continue
        identifier = x.rsplit("/", 1)[-1]
        if identifier not in best or rank[language] < best[identifier][0]:
            best[identifier] = (rank[language], label)
    return {identifier: value[1] for identifier, value in best.items()}


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "game"


def _replace_qids(value: Any, labels: Mapping[str, str]) -> Any:
    if isinstance(value, str):
        return labels.get(value, value) if QID_RE.match(value) else value
    if isinstance(value, list):
        output: list[str] = []
        for item in value:
            replacement = labels.get(item, item) if isinstance(item, str) and QID_RE.match(item) else item
            if replacement and isinstance(replacement, str) and not QID_RE.match(replacement) and replacement not in output:
                output.append(replacement)
        return output
    return value


def _classify(values: Any, table: Sequence[tuple[tuple[str, ...], str]]) -> list[str]:
    output: list[str] = []
    for raw in values or []:
        if not isinstance(raw, str):
            continue
        lower = raw.lower()
        for keys, canonical in table:
            if any(key in lower for key in keys):
                if canonical not in output:
                    output.append(canonical)
                break
    return output


def _classify_or_preserve(
    values: Any,
    table: Sequence[tuple[tuple[str, ...], str]],
    canonical_values: set[str],
) -> list[str]:
    if isinstance(values, list) and all(
        isinstance(value, str) and value in canonical_values for value in values
    ):
        return list(dict.fromkeys(values))
    return _classify(values, table)


def clean_games(
    games: Sequence[Mapping[str, Any]],
    resolver: Callable[[set[str]], Mapping[str, str]] | None = None,
) -> list[dict[str, Any]]:
    """Clean records in memory, resolving raw QID labels only when needed."""

    resolver = resolver or resolve_via_sparql
    cleaned = [dict(game) for game in games]
    unresolved: set[str] = set()
    for game in cleaned:
        for field in FIELDS:
            value = game.get(field)
            if isinstance(value, str) and QID_RE.match(value):
                unresolved.add(value)
            elif isinstance(value, list):
                unresolved.update(item for item in value if isinstance(item, str) and QID_RE.match(item))
    labels = dict(resolver(unresolved)) if unresolved else {}
    for game in cleaned:
        for field in FIELDS:
            if field in game:
                game[field] = _replace_qids(game[field], labels)
        raw_genres = game.get("genres")
        raw_themes = game.get("themes")
        theme_source = raw_themes if raw_themes is not None else raw_genres
        game["themes"] = _classify_or_preserve(theme_source, THEME_MAP, CANONICAL_THEMES)
        game["genres"] = _classify_or_preserve(raw_genres, GENRE_MAP, CANONICAL_GENRES)

    cleaned = [game for game in cleaned if game.get("name") and not QID_RE.match(str(game["name"]))]
    from collections import Counter

    title_count = Counter(game["name"] for game in cleaned)
    for game in cleaned:
        base = slugify(game["name"])
        if title_count[game["name"]] > 1 and game.get("year"):
            base = f"{base}-{game['year']}"
        game["slug"] = base
        game.pop("source", None)
    cleaned.sort(key=lambda game: (game.get("year") or 9999, game["name"]))
    return cleaned


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, list):
        raise ValueError("catalog JSON must contain a list")
    return payload


def _write(path: Path, games: Sequence[Mapping[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(list(games), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def clean_catalog(input_path: Path, output_path: Path, resolver=resolve_via_sparql) -> list[dict[str, Any]]:
    games = clean_games(_load(Path(input_path)), resolver=resolver)
    _write(Path(output_path), games)
    return games


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path, default=ROOT / "wd_games_1500.json")
    parser.add_argument("output", nargs="?", type=Path, default=ROOT / "wd_games_clean.json")
    args = parser.parse_args(argv)
    input_path = args.input if args.input.is_absolute() else ROOT / args.input
    output_path = args.output if args.output.is_absolute() else ROOT / args.output
    games = clean_catalog(input_path, output_path)
    print(f"cleaned {len(games)} games -> {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


clean_wikidata = clean_catalog
