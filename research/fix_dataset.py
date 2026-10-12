"""Fix two defects found by the builder check, applied to data/games.json.

Defect 1 — slug collisions (5 slugs shared by 10 games).
  Cause: the suffix was only added when the raw *name string* repeated, so
  case/punctuation variants ("SimCity" vs "Simcity") never got one, and
  same-name + same-year pairs collided anyway.
  Fix: guarantee uniqueness by appending the Wikidata QID to any residual clash.

Defect 2 — the same word appearing in both `genres` and `themes` (88 games,
  e.g. Horror x76, Sports x12).
  Cause: "horror"/"sports"/"racing" were listed in both mapping tables.
  Fix: a value may live in `themes` only if it is not already a `genre`.

Idempotent: safe to run repeatedly.  Run from the project root:
    python research/fix_dataset.py
"""
import json
import os
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "games.json")

with open(DATA, encoding="utf-8") as fh:
    games = json.load(fh)

# ---- Defect 2: themes must not repeat a genre ----------------------------
overlap_before = sum(1 for g in games if set(g.get("genres", [])) & set(g.get("themes", [])))
for g in games:
    genres = set(g.get("genres", []))
    g["themes"] = [t for t in g.get("themes", []) if t not in genres]

# ---- Defect 1: slugs must be unique -------------------------------------
seen: Counter = Counter()
for g in games:
    seen[g["slug"]] += 1

renamed = []
for g in games:
    if seen[g["slug"]] > 1:
        g["slug"] = f"{g['slug']}-{g['id'].lower()}"
        renamed.append((g["id"], g["name"], g["slug"]))

slugs = Counter(g["slug"] for g in games)
assert len(slugs) == len(games), "slug uniqueness still violated"

with open(DATA, "w", encoding="utf-8") as fh:
    json.dump(games, fh, ensure_ascii=False, indent=1)

print(f"games                : {len(games)}")
print(f"themes/genres overlap: {overlap_before} -> "
      f"{sum(1 for g in games if set(g.get('genres', [])) & set(g.get('themes', [])))}")
print(f"unique slugs         : {len(slugs)}/{len(games)}")
for qid, name, slug in renamed:
    print(f"  renamed {qid:10} {name[:34]:36} -> {slug}")
