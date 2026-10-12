"""Enrich data/games.json with Steam App IDs (Wikidata property P1733).

Why: cover art can only be sourced from Steam for games that have a Steam App ID.
Knowing exactly which games have one decides how many procedural covers we need.
Run from the project root:  python research/enrich_steam_appid.py
"""
import json
import os
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "games.json")
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; catalog enrichment)"


def sparql(query, retries=3):
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                ENDPOINT, data=data,
                headers={
                    "Accept": "application/sparql-results+json",
                    "User-Agent": UA,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
            with urllib.request.urlopen(req, timeout=180) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            print(f"  attempt {attempt + 1} failed: {exc}")
    return None


with open(DATA, encoding="utf-8") as fh:
    games = json.load(fh)

qids = [g["id"] for g in games]
values = " ".join(f"wd:{q}" for q in qids)
result = sparql(
    "SELECT ?g ?steam WHERE { "
    f"VALUES ?g {{ {values} }} "
    "?g wdt:P1733 ?steam . }"
)

if result is None:
    raise SystemExit("SPARQL failed; dataset left untouched")

steam = {}
for b in result["results"]["bindings"]:
    steam[b["g"]["value"].rsplit("/", 1)[-1]] = b["steam"]["value"]

for g in games:
    if g["id"] in steam:
        g["steamAppId"] = int(steam[g["id"]])

with open(DATA, "w", encoding="utf-8") as fh:
    json.dump(games, fh, ensure_ascii=False, indent=1)

with_id = sum(1 for g in games if "steamAppId" in g)
print(f"games total        : {len(games)}")
print(f"with steamAppId    : {with_id} ({with_id * 100 // len(games)}%)")
print(f"needs own cover art: {len(games) - with_id}")
