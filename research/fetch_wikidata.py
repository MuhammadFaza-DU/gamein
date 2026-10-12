"""Fetch a catalog of real video games from Wikidata (license: CC0).

Strategy: resolve the top-N most notable video games once (ORDER BY sitelinks),
then query each property separately with a VALUES clause and merge client-side.
This avoids the cartesian explosion of joining everything in one query.
"""
import json
import sys
import time
import urllib.parse
import urllib.request

ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; wikidata catalog build)"

N = int(sys.argv[1]) if len(sys.argv) > 1 else 400
OUT = sys.argv[2] if len(sys.argv) > 2 else "wd_games.json"


def sparql(query: str, retries: int = 3):
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                ENDPOINT,
                data=data,
                headers={
                    "Accept": "application/sparql-results+json",
                    "User-Agent": UA,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
            with urllib.request.urlopen(req, timeout=300) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            last = exc
            print(f"    attempt {attempt + 1} failed: {exc}", flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"SPARQL failed after {retries} attempts: {last}")


def rows(result):
    for b in result["results"]["bindings"]:
        yield {k: v["value"] for k, v in b.items()}


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


print(f"[1/7] resolving top {N} video games by sitelinks ...", flush=True)
t0 = time.time()
top = sparql(
    "SELECT ?game WHERE { ?game wdt:P31 wd:Q7889 ; wikibase:sitelinks ?links . } "
    f"ORDER BY DESC(?links) LIMIT {N}"
)
qids = [qid(r["game"]) for r in rows(top)]
print(f"      got {len(qids)} games in {time.time() - t0:.1f}s", flush=True)

values = " ".join(f"wd:{q}" for q in qids)

QUERIES = {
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

games: dict[str, dict] = {q: {"id": q} for q in qids}

for step, (name, query) in enumerate(QUERIES.items(), start=2):
    print(f"[{step}/7] fetching {name} ...", flush=True)
    t = time.time()
    result = sparql(query)
    count = 0
    for r in rows(result):
        g = games.setdefault(qid(r["game"]), {"id": qid(r["game"])})
        count += 1
        if name == "core":
            if r.get("gameLabel"):
                g.setdefault("name", r["gameLabel"])
            if r.get("gameDescription"):
                g.setdefault("description", r["gameDescription"])
            # note: "mul" (multilingual) labels are language-neutral brand names
            if r.get("date"):
                g.setdefault("releaseDates", []).append(r["date"])
        else:
            key = {"genres": "genres", "developers": "developers",
                   "publishers": "publishers", "platforms": "platforms",
                   "series": "series"}[name]
            label = r.get(
                {"genres": "genreLabel", "developers": "devLabel",
                 "publishers": "pubLabel", "platforms": "platLabel",
                 "series": "seriesLabel"}[name]
            )
            if label:
                g.setdefault(key, [])
                if label not in g[key]:
                    g[key].append(label)
    print(f"      {count} rows in {time.time() - t:.1f}s", flush=True)

# collapse release dates -> first release year
out = []
for g in games.values():
    dates = sorted(g.pop("releaseDates", []))
    if dates:
        g["firstRelease"] = dates[0][:10]
        g["year"] = int(dates[0][:4])
    g["source"] = "wikidata"
    out.append(g)

out.sort(key=lambda g: (g.get("year", 9999), g.get("name", "")))

with open(OUT, "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)

with_name = sum(1 for g in out if g.get("name"))
with_genre = sum(1 for g in out if g.get("genres"))
with_year = sum(1 for g in out if g.get("year"))
with_dev = sum(1 for g in out if g.get("developers"))
with_plat = sum(1 for g in out if g.get("platforms"))
print(f"\nwrote {OUT}: {len(out)} games")
print(f"  name={with_name} year={with_year} genre={with_genre} dev={with_dev} platform={with_plat}")
