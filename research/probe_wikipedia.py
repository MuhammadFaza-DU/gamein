"""Feasibility probe: can we replace the useless Wikidata description stubs with
real Wikipedia summaries?

43% of descriptions in data/games.json are literally "<year> video game".
This checks, on a small sample, whether we can:
  1. map a Wikidata QID -> English Wikipedia article title (via SPARQL sitelinks)
  2. fetch a real summary extract from the Wikipedia REST API

Read-only for the dataset: it only writes a report to research/_probe_report.md
Run from the project root:  python research/probe_wikipedia.py
"""
import json
import os
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "games.json")
REPORT = os.path.join(ROOT, "research", "_probe_report.md")
UA = "gamein-research/1.0 (local dev; description feasibility probe)"

out = []


def say(line=""):
    out.append(line)


with open(DATA, encoding="utf-8") as fh:
    games = json.load(fh)

stub_all = [
    g for g in games
    if g["description"].endswith("video game") and len(g["description"]) < 40
]
stubs = stub_all[:8]

say("# Probe: deskripsi Wikipedia sebagai pengganti stub Wikidata")
say()
say(f"- Total game di dataset: **{len(games)}**")
say(f"- Deskripsi berupa stub `\"<tahun> video game\"`: **{len(stub_all)}** ({len(stub_all) * 100 // len(games)}%)")
say(f"- Sampel yang diuji: **{len(stubs)}**")
say()
say("## Sampel (deskripsi Wikidata saat ini)")
say()
say("| QID | Nama | Deskripsi Wikidata |")
say("|---|---|---|")
for g in stubs:
    say(f"| `{g['id']}` | {g['name']} | `{g['description']}` |")

values = " ".join(f"wd:{g['id']}" for g in stubs)
query = (
    "SELECT ?g ?article WHERE { "
    f"VALUES ?g {{ {values} }} "
    "?article schema:about ?g ; schema:isPartOf <https://en.wikipedia.org/> . }"
)
data = urllib.parse.urlencode({"query": query}).encode()
req = urllib.request.Request(
    "https://query.wikidata.org/sparql", data=data,
    headers={"Accept": "application/sparql-results+json", "User-Agent": UA,
             "Content-Type": "application/x-www-form-urlencoded"},
)
with urllib.request.urlopen(req, timeout=120) as resp:
    payload = json.loads(resp.read().decode())

titles = {}
for b in payload["results"]["bindings"]:
    url = b["article"]["value"]
    titles[b["g"]["value"].rsplit("/", 1)[-1]] = urllib.parse.unquote(url.rsplit("/", 1)[-1])

say()
say(f"## Pemetaan ke artikel Wikipedia: {len(titles)}/{len(stubs)}")
say()
say("| Nama | Artikel enwiki | Panjang ringkasan | Ringkasan |")
say("|---|---|---|---|")
ok = 0
for g in stubs:
    title = titles.get(g["id"])
    if not title:
        say(f"| {g['name']} | *tidak ada* | — | — |")
        continue
    url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(title)
    try:
        rq = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(rq, timeout=30) as resp:
            d = json.loads(resp.read().decode())
        extract = d.get("extract", "").replace("\n", " ")
        say(f"| {g['name']} | `{title}` | {len(extract)} char | {extract[:220]}… |")
        ok += 1
    except Exception as exc:  # noqa: BLE001
        say(f"| {g['name']} | `{title}` | GAGAL: {exc} | — |")
    time.sleep(0.3)

say()
say(f"## Hasil: **{ok}/{len(stubs)}** berhasil mengambil ringkasan nyata")
say()
say("## Catatan lisensi")
say()
say("Teks Wikipedia berlisensi **CC BY-SA 4.0** — berbeda dari data katalog (CC0).")
say("Bila dipakai, wajib mencantumkan atribusi + tautan ke artikel sumber di setiap halaman.")

with open(REPORT, "w", encoding="utf-8") as fh:
    fh.write("\n".join(out) + "\n")

print(f"report written: {REPORT}")
print(f"result: {ok}/{len(stubs)}")
