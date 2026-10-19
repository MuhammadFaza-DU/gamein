"""Kumpulkan thumbnail 16:9 untuk seluruh record katalog.

Sumber berlapis, dari yang paling resmi ke yang paling longgar:

1. Steam CDN  - `header.jpg` resmi untuk record yang punya `steamAppId`.
2. Wikidata P18 - gambar dari Wikimedia Commons (lisensi bebas) via SPARQL.
3. DuckDuckGo - pencarian gambar sebagai upaya terakhir.

Hasil disimpan sebagai WebP di `src/assets/thumbs/<slug>.webp` supaya Astro bisa
meng-import-nya saat build (`import.meta.glob`), sehingga deploy tetap punya gambar.

Pemakaian:
    python research/fetch_thumbnails.py --limit 24     # uji cepat
    python research/fetch_thumbnails.py                # semua record
"""

from __future__ import annotations

import argparse
import concurrent.futures as futures
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATASET = ROOT / "data" / "enriched" / "games.json"
OUT_DIR = ROOT / "src" / "assets" / "thumbs"
MANIFEST = ROOT / "research" / "reports" / "thumbnail-sources.json"

TARGET_W, TARGET_H = 640, 360  # 16:9
WEBP_QUALITY = 82
UA = "gamein-research/1.0 (https://github.com/gamein; data collection; contact: local dev)"

STEAM_CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps/{appid}/header.jpg"
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/{name}?width=640"


def http_get(url: str, timeout: int = 25, referer: str | None = None, attempts: int = 5) -> bytes:
    """GET dengan retry. Wikimedia membalas 429 kalau diminta terlalu cepat."""

    headers = {"User-Agent": UA, "Accept": "image/*,*/*"}
    if referer:
        headers["Referer"] = referer

    delay = 1.0
    last: Exception | None = None
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            last = exc
            if exc.code == 429:
                retry_after = exc.headers.get("Retry-After")
                wait = float(retry_after) if retry_after and retry_after.isdigit() else delay
                time.sleep(min(wait, 20))
                delay = min(delay * 2, 16)
                continue
            if 400 <= exc.code < 500:
                raise
            time.sleep(delay)
            delay = min(delay * 2, 16)
        except Exception as exc:
            last = exc
            time.sleep(delay)
            delay = min(delay * 2, 16)

    raise last if last else RuntimeError(f"gagal mengambil {url}")


def to_webp(raw: bytes, slug: str) -> bool:
    """Potong ke 16:9 dan simpan WebP. False kalau bukan gambar valid."""

    try:
        image = Image.open(io.BytesIO(raw))
        image.load()
    except Exception:
        return False

    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGB")

    width, height = image.size
    if width < 140 or height < 55:
        return False

    target_ratio = TARGET_W / TARGET_H
    ratio = width / height

    if ratio < 1.2:
        # Logo persegi: jangan dipotong, tempel di kanvas 16:9 dengan latar gelap
        # supaya bentuknya tetap utuh.
        canvas = Image.new("RGB", (TARGET_W, TARGET_H), (11, 16, 13))
        scale = min(TARGET_W / width, TARGET_H / height)
        new_size = (max(1, int(width * scale)), max(1, int(height * scale)))
        resized = image.convert("RGBA").resize(new_size, Image.LANCZOS)
        offset = ((TARGET_W - new_size[0]) // 2, (TARGET_H - new_size[1]) // 2)
        canvas.paste(resized, offset, resized if resized.mode == "RGBA" else None)
        image = canvas
    elif ratio > target_ratio:
        new_width = int(height * target_ratio)
        left = (width - new_width) // 2
        image = image.crop((left, 0, left + new_width, height))
        image = image.resize((TARGET_W, TARGET_H), Image.LANCZOS)
    else:
        new_height = int(width / target_ratio)
        top = (height - new_height) // 2
        image = image.crop((0, top, width, top + new_height))
        image = image.resize((TARGET_W, TARGET_H), Image.LANCZOS)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    image.save(OUT_DIR / f"{slug}.webp", "WEBP", quality=WEBP_QUALITY, method=6)
    return True


def from_steam(record: dict) -> tuple[bytes, str] | None:
    appid = record.get("steamAppId")
    if not appid:
        return None
    url = STEAM_CDN.format(appid=appid)
    try:
        return http_get(url, referer="https://store.steampowered.com/"), url
    except Exception:
        return None


def wikidata_images(qids: list[str]) -> dict[str, str]:
    """Ambil P18 (gambar utama) untuk banyak QID dalam satu kueri SPARQL."""

    values = " ".join(f"wd:{qid}" for qid in qids)
    query = f"""
SELECT ?item ?image WHERE {{
  VALUES ?item {{ {values} }}
  OPTIONAL {{ ?item wdt:P18 ?image. }}
}}"""
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode(
        {"query": query, "format": "json"}
    )
    try:
        raw = http_get(url, timeout=60)
        payload = json.loads(raw)
    except Exception as exc:
        print(f"  wikidata gagal: {type(exc).__name__}", flush=True)
        return {}

    found: dict[str, str] = {}
    for row in payload.get("results", {}).get("bindings", []):
        qid = row["item"]["value"].rsplit("/", 1)[-1]
        image = row.get("image", {}).get("value")
        if image and qid not in found:
            name = urllib.parse.unquote(image.rsplit("/", 1)[-1])
            found[qid] = COMMONS.format(name=urllib.parse.quote(name))
    return found


def from_url(url: str, referer: str | None = None) -> bytes | None:
    try:
        return http_get(url, referer=referer)
    except Exception:
        return None


def pageimage(lang: str, title: str) -> str | None:
    """Gambar utama artikel Wikipedia (lisensi bebas), kalau ada."""

    params = {
        "action": "query",
        "titles": title,
        "prop": "pageimages",
        "pithumbsize": "640",
        "format": "json",
        "redirects": "1",
    }
    url = f"https://{lang}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params)
    try:
        raw = http_get(url, timeout=20)
        data = json.loads(raw)
    except Exception:
        return None
    for page in data.get("query", {}).get("pages", {}).values():
        thumb = page.get("thumbnail", {}).get("source")
        if thumb:
            return thumb
    return None


def from_wikipedia(record: dict, sitelinks: dict) -> tuple[bytes, str] | None:
    links = sitelinks.get(record.get("id", ""), {})
    for lang in ("en", "id"):
        title = links.get(lang)
        if not title:
            continue
        url = pageimage(lang, title)
        if not url:
            continue
        blob = from_url(url)
        if blob and len(blob) > 3000:
            return blob, url
    return None


def ddg_image(query: str) -> tuple[bytes, str] | None:
    """Cari satu gambar lewat DuckDuckGo Images (upaya terakhir)."""

    try:
        landing = "https://duckduckgo.com/?" + urllib.parse.urlencode(
            {"q": query, "iax": "images", "ia": "images"}
        )
        html = http_get(landing, timeout=20).decode("utf-8", errors="replace")
        match = re.search(r"vqd=[\"']?([\d-]+)[\"']?", html)
        if not match:
            return None
        vqd = match.group(1)

        api = "https://duckduckgo.com/i.js?" + urllib.parse.urlencode(
            {"l": "us-en", "o": "json", "q": query, "vqd": vqd, "f": ",,,", "p": "1"}
        )
        raw = http_get(api, timeout=20, referer=landing)
        results = json.loads(raw).get("results", [])
    except Exception:
        return None

    for item in results[:5]:
        image_url = item.get("image")
        if not image_url:
            continue
        blob = from_url(image_url, referer=landing)
        if blob and len(blob) > 5000:
            return blob, image_url
    return None


def _names_match(record_name: str, title: str) -> bool:
    """Judul artikel harus memuat nama game; mencegah gambar game lain."""

    def normalize(value: str) -> str:
        value = value.casefold()
        value = re.sub(r"\([^)]*\)", " ", value)
        value = re.sub(r"[^a-z0-9]+", " ", value)
        return " ".join(value.split())

    wanted = normalize(record_name)
    found = normalize(title)
    if not wanted or not found:
        return False
    # Cocok di batas kata: "Joust" cocok dengan "Joust video game", tetapi
    # tidak dengan "Jousting".
    if re.search(rf"\b{re.escape(wanted)}\b", found):
        return True
    # Nama pendek ("Joust") mudah salah cocok; tuntut kecocokan kata penuh.
    wanted_words = set(wanted.split())
    found_words = set(found.split())
    return wanted_words <= found_words


def wiki_search_image(
    name: str, year, record_name: str
) -> tuple[bytes, str] | None:
    """Cari artikel Wikipedia yang punya gambar, hanya bila judulnya cocok."""

    for lang in ("en", "id"):
        params = {
            "action": "query",
            "generator": "search",
            "gsrsearch": f"{name} {year} video game",
            "gsrlimit": "5",
            "prop": "pageimages",
            "pithumbsize": "640",
            "format": "json",
        }
        url = f"https://{lang}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params)
        try:
            data = json.loads(http_get(url, timeout=20))
        except Exception:
            continue
        for page in data.get("query", {}).get("pages", {}).values():
            thumb = page.get("thumbnail", {}).get("source")
            if not thumb:
                continue
            if not _names_match(record_name, str(page.get("title", ""))):
                continue
            blob = from_url(thumb)
            if blob and len(blob) > 3000:
                return blob, thumb
    return None


def process(record: dict, commons: dict[str, str], sitelinks: dict) -> tuple[str, str]:
    slug = record["slug"]
    destination = OUT_DIR / f"{slug}.webp"
    if destination.exists() and destination.stat().st_size > 2000:
        return slug, "sudah-ada"

    # 1. Steam: header resmi.
    steam = from_steam(record)
    if steam and to_webp(steam[0], slug):
        return slug, "steam"

    # 2. Wikidata P18 (Wikimedia Commons).
    image_url = commons.get(record.get("id", ""))
    if image_url:
        blob = from_url(image_url)
        if blob and to_webp(blob, slug):
            return slug, "wikimedia"

    # 3. Gambar utama artikel Wikipedia (lisensi bebas).
    wiki = from_wikipedia(record, sitelinks)
    if wiki and to_webp(wiki[0], slug):
        return slug, "wikipedia"

    # 4. Cari artikel Wikipedia lain yang punya gambar (judul harus cocok).
    name = record.get("name", slug)
    searched = wiki_search_image(name, record.get("year", ""), name)
    if searched and to_webp(searched[0], slug):
        return slug, "wikipedia-search"

    # 5. Mesin pencari, upaya terakhir.
    year = record.get("year", "")
    for query in (f"{name} {year} game cover", f"{name} game"):
        found = ddg_image(query)
        if found and to_webp(found[0], slug):
            return slug, "search"

    return slug, "gagal"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=0, help="batasi jumlah record (uji cepat)")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args(argv)

    records = json.loads(DATASET.read_text(encoding="utf-8"))
    if args.limit:
        records = records[: args.limit]

    print(f"record diproses: {len(records)}", flush=True)

    sitelinks_path = ROOT / ".cache" / "data-readiness" / "sitelinks.json"
    sitelinks = (
        json.loads(sitelinks_path.read_text(encoding="utf-8"))
        if sitelinks_path.exists()
        else {}
    )

    qids = [r["id"] for r in records if r.get("id")]
    commons: dict[str, str] = {}
    for start in range(0, len(qids), 200):
        batch = qids[start : start + 200]
        commons.update(wikidata_images(batch))
        print(f"  wikidata: {len(commons)} gambar ditemukan sejauh ini", flush=True)
        time.sleep(1)

    stats: dict[str, int] = {}
    started = time.time()
    with futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        pending = {pool.submit(process, r, commons, sitelinks): r for r in records}
        for index, done in enumerate(futures.as_completed(pending), 1):
            slug, source = done.result()
            stats[source] = stats.get(source, 0) + 1
            if index % 25 == 0 or index == len(records):
                elapsed = time.time() - started
                print(f"  {index}/{len(records)} ({elapsed:.0f}s) {stats}", flush=True)

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(
        json.dumps({"stats": stats, "total": len(records)}, indent=2), encoding="utf-8"
    )
    print(f"\nselesai: {stats}", flush=True)
    print(f"file tersimpan: {len(list(OUT_DIR.glob('*.webp')))}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
