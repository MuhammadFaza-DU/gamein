"""Measure real coverage of candidate description sources.

The dataset's own descriptions are stubs (43% are literally "<year> video game").
Before promising an enrichment plan, measure what each keyless source can actually
cover, on a random sample of the catalog.

Sources probed:
  1. Wikipedia English (enwiki)  - CC BY-SA 4.0
  2. Wikipedia Indonesian (idwiki) - CC BY-SA 4.0  (native text for the /id/ locale)
  3. Steam Store appdetails short_description - only for the 760 games with a
     Steam App ID; publisher marketing copy (copyright: not free to reuse)

Writes research/_sources_report.md. Read-only for data/games.json.
Run from the project root:  python research/probe_sources.py
"""
import json
import os
import random
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "games.json")
REPORT = os.path.join(ROOT, "research", "_sources_report.md")
UA = "gamein-research/1.0 (local dev; source coverage probe)"
SAMPLE = 120

out = []


def say(line=""):
    out.append(line)

with open(DATA, encoding="utf-8") as fh:
    games = json.load(fh)

random.seed(42)
sample = random.sample(games, SAMPLE)
values = " ".join(f"wd:{g['id']}" for g in sample)

say("# Cakupan sumber deskripsi (sampel acak)")
say()
say(f"- Total katalog: **{len(games)}** game")
say(f"- Sampel diuji: **{len(sample)}** game (acak, seed 42)")
say()

# ---- Wikipedia coverage (en + id) via Wikidata sitelinks ------------------
WIKIS = {
    "enwiki": "https://en.wikipedia.org/",
    "idwiki": "https://id.wikipedia.org/",
}
query = (
    "SELECT ?g ?article WHERE { "
    f"VALUES ?g {{ {values} }} "
    "?article schema:about ?g ; schema:isPartOf ?wiki . "
    "VALUES ?wiki { <https://en.wikipedia.org/> <https://id.wikipedia.org/> } }"
)
data = urllib.parse.urlencode({"query": query}).encode()
req = urllib.request.Request(
    "https://query.wikidata.org/sparql", data=data,
    headers={"Accept": "application/sparql-results+json", "User-Agent": UA,
             "Content-Type": "application/x-www-form-urlencoded"},
)
with urllib.request.urlopen(req, timeout=180) as resp:
    payload = json.loads(resp.read().decode())

coverage = {k: {} for k in WIKIS}
for b in payload["results"]["bindings"]:
    qid = b["g"]["value"].rsplit("/", 1)[-1]
    url = b["article"]["value"]
    for key, base in WIKIS.items():
        if url.startswith(base):
            coverage[key][qid] = urllib.parse.unquote(url[len(base) + len("wiki/"):])

say("## 1. Wikipedia (lewat sitelink Wikidata)")
say()
say("| Sumber | Punya artikel | Cakupan |")
say("|---|---|---|")
for key in WIKIS:
    n = len(coverage[key])
    say(f"| {key} | {n}/{len(sample)} | **{n * 100 // len(sample)}%** |")

both = set(coverage["enwiki"]) & set(coverage["idwiki"])
say()
say(f"- Punya artikel **Inggris DAN Indonesia**: **{len(both)}/{len(sample)} ({len(both) * 100 // len(sample)}%)**")
say(f"- Hanya Inggris: {len(set(coverage['enwiki']) - set(coverage['idwiki']))}")
say(f"- Hanya Indonesia: {len(set(coverage['idwiki']) - set(coverage['enwiki']))}")
say(f"- Tidak punya artikel Wikipedia sama sekali: **{len(sample) - len(set(coverage['enwiki']) | set(coverage['idwiki']))}**")

# ---- verify the REST endpoint really returns text for idwiki -------------
say()
say("## 2. Uji ambil teks nyata (idwiki)")
say()
id_sample = list(coverage["idwiki"].items())[:5]
ok = 0
say("| Artikel | Panjang | Cuplikan |")
say("|---|---|---|")
for qid, title in id_sample:
    url = "https://id.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(title)
    try:
        rq = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(rq, timeout=30) as resp:
            d = json.loads(resp.read().decode())
        ex = (d.get("extract") or "").replace("\n", " ")
        say(f"| `{title}` | {len(ex)} char | {ex[:170]}… |")
        ok += 1
    except Exception as exc:  # noqa: BLE001
        say(f"| `{title}` | GAGAL: {exc} | — |")
    time.sleep(0.3)
say()
say(f"Berhasil: **{ok}/{len(id_sample)}**")

# ---- Steam short_description availability --------------------------------
say()
say("## 3. Steam Store appdetails (hanya untuk 760 game ber-steamAppId)")
say()
steam_ids = [g["steamAppId"] for g in sample if "steamAppId" in g][:5]
say(f"- Game dalam sampel yang punya steamAppId: {sum(1 for g in sample if 'steamAppId' in g)}/{len(sample)}")
say()
say("| appid | Ada short_description? | Panjang |")
say("|---|---|---|")
for appid in steam_ids:
    url = f"https://store.steampowered.com/api/appdetails?appids={appid}&l=english"
    try:
        rq = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(rq, timeout=30) as resp:
            d = json.loads(resp.read().decode())
        entry = d.get(str(appid), {})
        sd = (entry.get("data") or {}).get("short_description", "")
        say(f"| {appid} | {'ya' if sd else 'tidak'} | {len(sd)} char |")
    except Exception as exc:  # noqa: BLE001
        say(f"| {appid} | GAGAL: {exc} | — |")
    time.sleep(1.2)

say()
say("## Catatan lisensi per sumber")
say()
say("| Sumber | Lisensi | Boleh dipakai? |")
say("|---|---|---|")
say("| Wikipedia (en/id) | CC BY-SA 4.0 | Ya, dengan atribusi + tautan sumber |")
say("| Wikidata | CC0 | Ya, tanpa syarat |")
say("| Steam appdetails `short_description` | Hak cipta penerbit | **Tidak bebas** — teks pemasaran penerbit |")

with open(REPORT, "w", encoding="utf-8") as fh:
    fh.write("\n".join(out) + "\n")

print(f"report written: {REPORT}")
