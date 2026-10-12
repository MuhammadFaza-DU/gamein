"""Clean the raw Wikidata catalog.

Defects found in the raw pull and how they are fixed here:
  1. The SPARQL label service fell back to raw QIDs for many field values,
     because those items have no English label (they carry a `mul` label, e.g.
     Q48263 = "Xbox 360"). Fixed by re-pulling the fetch with a
     "en,id,mul" fallback, then mopping up any leftover QID via one SPARQL query.
  2. Genres were mixed with narrative themes (e.g. "post-apocalyptic video game")
     -> split into canonical `genres` (gameplay) and `themes` (setting).
  3. Titles are not unique (three games are called "Sonic the Hedgehog")
     -> add a slug disambiguated by release year.
"""
import json
import re
import time
import urllib.parse
import urllib.request
from collections import Counter

ENDPOINT = "https://query.wikidata.org/sparql"
UA = "gamein-research/1.0 (local dev; wikidata catalog build)"
QID_RE = re.compile(r"^Q\d+$")

FIELDS = ["name", "genres", "developers", "publishers", "platforms", "series"]

GENRE_MAP = [
    (("first-person shooter", "third-person shooter", "shooter", "shoot 'em up",
      "light gun shooter", "twin-stick shooter", "rail shooter", "bullet hell"), "Shooter"),
    (("action role-playing", "role-playing", "jrpg", "mmorpg", "tactical role-playing",
      "action rpg", "roguelike"), "RPG"),
    (("action-adventure",), "Action-Adventure"),
    (("metroidvania",), "Metroidvania"),
    (("platformer", "platform game"), "Platformer"),
    (("real-time strategy", "turn-based strategy", "strategy", "4x",
      "tower defense", "artillery"), "Strategy"),
    (("racing", "vehicular combat", "kart racing"), "Racing"),
    (("association football", "sports", "basketball", "baseball", "golf",
      "tennis", "cricket", "boxing", "skateboarding", "snowboarding",
      "american football", "ice hockey"), "Sports"),
    (("puzzle", "maze", "logic"), "Puzzle"),
    (("fighting", "beat 'em up"), "Fighting"),
    (("survival horror", "horror"), "Horror"),
    (("music", "rhythm"), "Rhythm"),
    (("sandbox", "construction and management", "city-building",
      "business simulation", "god game", "simulation", "flight simulator",
      "life simulation", "vehicle simulation", "management"), "Simulation"),
    (("stealth",), "Stealth"),
    (("massively multiplayer", "moba"), "MMO"),
    (("visual novel",), "Visual Novel"),
    (("point-and-click", "adventure", "interactive fiction", "text adventure"), "Adventure"),
    (("party", "mini-game", "trivia", "quiz"), "Party"),
    (("educational",), "Educational"),
    (("action", "hack and slash", "run and gun"), "Action"),
]

THEME_MAP = [
    (("science fiction", "cyberpunk", "space", "post-apocalyptic", "dystopian",
      "apocalyptic", "alien"), "Sci-Fi"),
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


def resolve_via_sparql(qids):
    """Map QID -> label using one SPARQL query (avoids Wikimedia API rate limits)."""
    if not qids:
        return {}
    values = " ".join(f"wd:{q}" for q in sorted(qids))
    query = (
        "SELECT ?x ?l ?lang WHERE { "
        f"VALUES ?x {{ {values} }} "
        "?x rdfs:label ?l . BIND(lang(?l) AS ?lang) }"
    )
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    for attempt in range(3):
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
                payload = json.loads(resp.read().decode("utf-8"))
            break
        except Exception as exc:  # noqa: BLE001
            print(f"    resolve attempt {attempt + 1} failed: {exc}", flush=True)
            time.sleep(5 * (attempt + 1))
    else:
        return {}

    best = {}
    rank = {lang: i for i, lang in enumerate(PREFERRED_LANGS)}
    for b in payload["results"]["bindings"]:
        x, label, lang = b["x"]["value"], b["l"]["value"], b.get("lang", {}).get("value", "")
        if lang not in rank:
            continue
        qid = x.rsplit("/", 1)[-1]
        if qid not in best or rank[lang] < best[qid][0]:
            best[qid] = (rank[lang], label)
    return {q: v[1] for q, v in best.items()}


with open("wd_games_1500.json", encoding="utf-8") as fh:
    games = json.load(fh)

# ---- 1. mop up any remaining raw QID values ------------------------------
unresolved = set()
for g in games:
    for field in FIELDS:
        v = g.get(field)
        if isinstance(v, str) and QID_RE.match(v):
            unresolved.add(v)
        elif isinstance(v, list):
            unresolved.update(x for x in v if QID_RE.match(x))
print(f"[1] leftover raw QID values: {len(unresolved)}")
labels = resolve_via_sparql(unresolved)
print(f"    resolved via SPARQL: {len(labels)} / {len(unresolved)}")


def fix(v):
    """Replace a QID with its label; leave normal strings untouched."""
    if isinstance(v, str):
        return labels.get(v, v) if QID_RE.match(v) else v
    if isinstance(v, list):
        out = []
        for x in v:
            y = labels.get(x, x) if QID_RE.match(x) else x
            if y and not QID_RE.match(y) and y not in out:
                out.append(y)
        return out
    return v


for g in games:
    for field in FIELDS:
        if field in g:
            g[field] = fix(g[field])

# ---- 2. split gameplay genre from narrative theme ------------------------
def classify(values, table):
    out = []
    for raw in values or []:
        low = raw.lower()
        for keys, canon in table:
            if any(k in low for k in keys):
                if canon not in out:
                    out.append(canon)
                break
    return out


for g in games:
    g["themes"] = classify(g.get("genres"), THEME_MAP)
    g["genres"] = classify(g.get("genres"), GENRE_MAP)

# ---- 3. drop unusable rows, add slug ------------------------------------
before = len(games)
games = [g for g in games if g.get("name") and not QID_RE.match(g["name"])]
dropped = before - len(games)


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "game"


title_count = Counter(g["name"] for g in games)
for g in games:
    base = slugify(g["name"])
    if title_count[g["name"]] > 1 and g.get("year"):
        base = f"{base}-{g['year']}"
    g["slug"] = base
    g.pop("source", None)

games.sort(key=lambda g: (g.get("year") or 9999, g["name"]))

with open("wd_games_clean.json", "w", encoding="utf-8") as fh:
    json.dump(games, fh, ensure_ascii=False, indent=1)

print(f"\n[3] dropped (no usable title): {dropped}")
print(f"    final games: {len(games)}")
for field in ("year", "genres", "developers", "publishers", "platforms", "themes", "description"):
    n = sum(1 for g in games if g.get(field))
    print(f"    {field:12} {n:5}  ({n * 100 // len(games)}%)")

print("\ncanonical genres:")
for k, c in Counter(x for g in games for x in g["genres"]).most_common():
    print(f"  {c:5}  {k}")
print("\nthemes:")
for k, c in Counter(x for g in games for x in g["themes"]).most_common():
    print(f"  {c:5}  {k}")
print("\ntop platforms:")
for k, c in Counter(x for g in games for x in g.get("platforms", [])).most_common(15):
    print(f"  {c:5}  {k}")
print(f"\nminified size = {len(json.dumps(games)) / 1024 / 1024:.2f} MB")

print("\n--- sample cards ---")
for g in games[::150]:
    print(f"  {g.get('year')}  {g['name'][:40]:42} "
          f"{(g.get('genres') or ['-'])[0][:16]:18} "
          f"{(g.get('developers') or ['-'])[0][:20]:22} "
          f"plat={len(g.get('platforms', []))} "
          f"slug={g['slug'][:34]}")
    print(f"        {g.get('description','')[:100]}")
