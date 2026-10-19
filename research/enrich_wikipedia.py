"""Fetch Wikipedia summaries for catalog records and attach them with provenance.

Design notes that matter for correctness:

* ``summaries`` is nested per language (``summaries[lang][title]``).  The English
  and Indonesian article for the same game can share an identical title, so a
  flat title key would collide.
* A sitelink is trusted metadata, but a sitelink can still point at a
  disambiguation page or at an article about something else.  Every extract is
  therefore checked against the record's own name and a game word before use.
* Network access is injected (``query_runner`` / ``http_get``) so the whole
  stage is testable without touching Wikimedia.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Iterable, Mapping, Sequence

from research.provenance import (
    WIKIPEDIA_LICENSE,
    attach_sources,
    wikidata_source,
    wikipedia_source,
)
from research.jsonio import write_json_atomic

SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"
WIKI_API = "https://{lang}.wikipedia.org/w/api.php"
USER_AGENT = "gamein-research/1.0 (local dev; data readiness gate)"

MAX_SUMMARY_CHARS = 2000
LANG_PREFERENCE = ("en", "id")

# A lead section that stops mid-sentence reads as a broken quote, and a handful
# of Wikipedia leads carry editor opinion instead of encyclopedic prose.  Both
# are refused: the reader gets the other language plus an honest notice, which
# is better than publishing a truncated or vandalised sentence.
SENTENCE_ENDINGS = (".", "!", "?", '"', "\u201d", "\u2019")
VANDALISM_MARKERS = (
    "burik",
    "bapuk",
    "jelek",
    "sampah",
    "noob",
    "ribet",
    "ancur",
    "menurut saya",
    "wtf",
)

# Single words that identify a game medium.  Matched against whole words only:
# a substring test would let "game" match "gameplay" and "oni" match "Sonic".
GAME_WORD_TOKENS = frozenset(
    {
        "game",
        "games",
        "gim",
        "arcade",
        "simulator",
        "shooter",
        "adventure",
        "strategy",
        "puzzle",
        "platformer",
        "racing",
        "fighting",
        "sports",
        "rpg",
        "permainan",
    }
)
GAME_WORD_PHRASES = ("video game", "permainan video", "role playing")
STOPWORDS = frozenset(
    {"the", "and", "for", "with", "from", "video", "game", "games", "edition", "series"}
)

QueryRunner = Callable[[str], dict[str, Any]]
HttpGet = Callable[[str], dict[str, Any]]


def _normalize(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", str(value).lower())
    stripped = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", stripped).split())


def _tokens(value: str) -> list[str]:
    """Distinctive words of a title: no parentheticals, no stopwords.

    Years are deliberately kept: several catalog entries are literally named
    after a number ("1942", "2048", "F1 2010"), and stripping them would leave
    the title with no comparable token at all.
    """

    cleaned = re.sub(r"\([^)]*\)", " ", str(value))
    return [
        word
        for word in _normalize(cleaned).split()
        if (len(word) >= 2 or word.isdigit()) and word not in STOPWORDS
    ]


def _match_ratio(candidate: str, text: str, words: set[str] | None = None) -> float:
    """Fraction of the title's distinctive words that appear in the extract.

    Matching is per word, never per substring: "Oni" must not match "Sonic".
    """

    vocabulary = words if words is not None else set(text.split())
    tokens = _tokens(candidate)
    if not tokens:
        # Titles such as "F.E.A.R." reduce to single letters; fall back to the
        # whole normalised title, anchored on word boundaries.
        key = _normalize(candidate)
        return 1.0 if key and f" {key} " in f" {text} " else 0.0
    matched = sum(1 for token in tokens if token in vocabulary)
    return matched / len(tokens)


def _has_game_word(text: str, words: set[str]) -> bool:
    if words & GAME_WORD_TOKENS:
        return True
    padded = f" {text} "
    return any(f" {phrase} " in padded for phrase in GAME_WORD_PHRASES)


def summary_is_trustworthy(
    extract: str,
    name: str,
    year: int,
    *,
    title: str | None = None,
    threshold: float = 0.5,
) -> bool:
    """True when the extract plausibly describes this game.

    Matching only the record name is too strict: Wikidata stores some games
    under a romanised or localised name while the article uses the English one
    ("Gooruden Akkusu" vs "Golden Axe").  The sitelink title is therefore
    accepted as an alternative, but a game-medium word is still required so an
    unrelated article that merely shares a word cannot pass.

    ``threshold`` is raised by the caller when the article title redirected,
    because a redirect can land on a broader topic (a franchise page) that
    mentions the game only in passing.
    """

    if not isinstance(extract, str) or not extract.strip():
        return False

    text = _normalize(extract)
    words = set(text.split())

    if not _has_game_word(text, words):
        # Without a game-medium word, only an exact name match plus the release
        # year is convincing enough.
        return _match_ratio(name, text, words) == 1.0 and str(year) in words

    for candidate in (name, title):
        if candidate and _match_ratio(candidate, text, words) >= threshold:
            return True
    return False


def _trim_summary_with_flag(
    text: str, max_chars: int = MAX_SUMMARY_CHARS
) -> tuple[str, bool]:
    """Collapse whitespace and cap the text, reporting whether it was cut.

    The flag is not cosmetic: CC BY-SA 4.0 requires saying that a work was
    changed, so every shortened summary must be able to prove it was shortened.
    """

    collapsed = " ".join(str(text).split())
    if len(collapsed) <= max_chars:
        return collapsed, False
    window = collapsed[:max_chars]
    sentence_end = window.rfind(". ")
    if sentence_end >= max_chars // 2:
        # Cutting at the last complete sentence keeps the text readable; the
        # boundary pair ends at most at max_chars, so the cap still holds.
        return window[: sentence_end + 1].strip(), True
    # No usable sentence boundary: cut at the last word and mark the cut.  The
    # ellipsis costs one character, so the base is one short of the cap.
    space = window.rfind(" ")
    base = window[:space] if space > 0 else collapsed[: max_chars - 1]
    return base.strip() + "…", True


def _trim_summary(text: str, max_chars: int = MAX_SUMMARY_CHARS) -> str:
    return _trim_summary_with_flag(text, max_chars)[0]


def summary_looks_publishable(text: str, name: str, title: str) -> bool:
    """True when a lead section is complete prose fit to quote.

    Two failure modes are refused here rather than shown to a reader:

    * The lead stops mid-sentence.  Wikipedia returns a plain-text extract that
      can end mid-clause, and a quote that breaks off reads as a rendering bug.
    * The lead carries editor opinion ("game ini burik", "noob").  That is not
      encyclopedic prose and must not be republished as one.

    A marker that is part of the game name or the article title is not treated
    as vandalism: "Noob Saibot" is a Mortal Kombat character, not an insult.
    """

    stripped = str(text).strip()
    if not stripped:
        return False
    if not stripped.endswith(SENTENCE_ENDINGS):
        return False

    name_lower = str(name).casefold()
    title_lower = str(title).casefold()
    for marker in VANDALISM_MARKERS:
        if marker in name_lower or marker in title_lower:
            # A game can legitimately be named with the word.
            continue
        for match in re.finditer(rf"\b{re.escape(marker)}\b", stripped, re.IGNORECASE):
            # Proper nouns such as "Noob Saibot" are names, not insults: they
            # are capitalised and followed by another capitalised word.
            if match.group(0)[:1].isupper() and re.match(
                r"\s+[A-Z]", stripped[match.end() : match.end() + 2]
            ):
                continue
            return False
    return True


def _http_get_json(url: str, timeout: int = 60, retries: int = 6) -> dict[str, Any]:
    """GET JSON with rate-limit aware retries.

    Wikimedia answers 429 when a batch is too expensive for the current load.
    The wait therefore follows ``Retry-After`` when present and otherwise backs
    off exponentially, instead of retrying quickly and making it worse.
    """

    last: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(
                url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"}
            )
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            last = exc
            retry_after = exc.headers.get("Retry-After") if exc.headers else None
            try:
                wait = float(retry_after) if retry_after else 5 * (2**attempt)
            except (TypeError, ValueError):
                wait = 5 * (2**attempt)
            wait = min(wait, 120.0)
            print(f"      HTTP {exc.code}; waiting {wait:.0f}s before retry", flush=True)
            time.sleep(wait)
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"HTTP request failed after {retries} attempts: {url}: {last}")


def _sparql(query: str, timeout: int = 300, retries: int = 3) -> dict[str, Any]:
    data = urllib.parse.urlencode({"query": query}).encode("utf-8")
    last: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(
                SPARQL_ENDPOINT,
                data=data,
                headers={
                    "Accept": "application/sparql-results+json",
                    "User-Agent": USER_AGENT,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(4 * (attempt + 1))
    raise RuntimeError(f"SPARQL failed after {retries} attempts: {last}")


def _title_from_uri(uri: str) -> str:
    return urllib.parse.unquote(uri.rsplit("/", 1)[-1]).replace("_", " ")


def fetch_sitelinks(
    qids: Sequence[str],
    *,
    query_runner: QueryRunner | None = None,
    chunk: int = 150,
) -> dict[str, dict[str, str]]:
    """Map each QID to its English and Indonesian Wikipedia article titles."""

    runner = query_runner or _sparql
    output: dict[str, dict[str, str]] = {}
    unique = list(dict.fromkeys(qids))
    for start in range(0, len(unique), chunk):
        block = unique[start : start + chunk]
        values = " ".join(f"wd:{value}" for value in block)
        result = runner(
            "SELECT ?game ?enArticle ?idArticle WHERE { "
            f"VALUES ?game {{ {values} }} "
            "OPTIONAL { ?enArticle schema:about ?game ; schema:isPartOf <https://en.wikipedia.org/> . } "
            "OPTIONAL { ?idArticle schema:about ?game ; schema:isPartOf <https://id.wikipedia.org/> . } "
            "}"
        )
        for binding in result.get("results", {}).get("bindings", []):
            gid = binding["game"]["value"].rsplit("/", 1)[-1]
            entry = output.setdefault(gid, {})
            if "enArticle" in binding:
                entry["en"] = _title_from_uri(binding["enArticle"]["value"])
            if "idArticle" in binding:
                entry["id"] = _title_from_uri(binding["idArticle"]["value"])
    return output


def _page_entry(page: Mapping[str, Any], lang: str) -> dict[str, Any] | None:
    if "missing" in page or "invalid" in page:
        return None
    title = page.get("title")
    extract = page.get("extract") or ""
    if not isinstance(title, str) or not extract.strip():
        return None
    return {
        "title": title,
        "extract": extract,
        "url": f"https://{lang}.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
        "lang": lang,
        "disambiguation": "disambiguation" in (page.get("pageprops") or {}),
    }


def fetch_summaries(
    titles: Iterable[str],
    lang: str,
    *,
    http_get: HttpGet | None = None,
    batch: int = 20,
    cache: dict[str, dict[str, Any]] | None = None,
    cache_path: Path | None = None,
    pause: float = 1.0,
) -> dict[str, dict[str, Any]]:
    """Fetch intro extracts for `titles`, resuming from `cache` when provided.

    Returns a mapping keyed by the *requested* title, so callers can look up a
    sitelink title directly even when the API normalised or redirected it.
    """

    getter = http_get or _http_get_json
    store: dict[str, dict[str, Any]] = dict(cache or {})
    pending = [title for title in dict.fromkeys(titles) if title not in store]
    total_batches = (len(pending) + batch - 1) // batch
    print(f"    {lang}: {len(store)} cached, {len(pending)} to fetch, {total_batches} batches", flush=True)

    for start in range(0, len(pending), batch):
        block = pending[start : start + batch]
        print(f"    {lang}: batch {start // batch + 1}/{total_batches}", flush=True)
        params = {
            "action": "query",
            "format": "json",
            "formatversion": "2",
            "prop": "extracts|pageprops",
            "exintro": "1",
            "explaintext": "1",
            "exlimit": "max",
            "redirects": "1",
            "titles": "|".join(block),
        }
        url = WIKI_API.format(lang=lang) + "?" + urllib.parse.urlencode(params)
        payload = getter(url)

        query = payload.get("query", {})
        aliases: dict[str, str] = {}
        for item in query.get("normalized", []) or []:
            aliases[item["from"]] = item["to"]
        for item in query.get("redirects", []) or []:
            aliases[item["from"]] = item["to"]

        by_title: dict[str, dict[str, Any]] = {}
        for page in query.get("pages", []) or []:
            entry = _page_entry(page, lang)
            if entry is not None:
                by_title[entry["title"]] = entry

        for requested in block:
            resolved = requested
            seen: set[str] = set()
            while resolved in aliases and resolved not in seen:
                seen.add(resolved)
                resolved = aliases[resolved]
            entry = by_title.get(resolved) or by_title.get(requested)
            if entry is not None:
                store[requested] = entry

        if cache_path is not None:
            write_json_atomic(cache_path, store)
        if start + batch < len(pending):
            time.sleep(pause)

    return {title: store[title] for title in dict.fromkeys(titles) if title in store}


def enrich_records(
    records: Sequence[Mapping[str, Any]],
    sitelinks: Mapping[str, Mapping[str, str]],
    summaries: Mapping[str, Mapping[str, Mapping[str, Any]]],
    retrieved_at: str,
    *,
    live: bool = True,
    wikidata_retrieved_at: str | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Attach per-language ``summaries`` and honest ``sources`` to every record.

    Every language that passes the trust guard is kept, not just the first one:
    the site renders Indonesian text on ``/id/`` and English on ``/en/``, and a
    reader must not get English just because English happened to be checked
    first.  Each bundle carries its own ``truncated`` flag because the
    attribution has to state that the quoted work was shortened.

    ``retrieved_at`` dates the Wikipedia text fetched by this stage.
    ``wikidata_retrieved_at`` dates the metadata backbone, which usually comes
    from an earlier baseline import; it must not be stamped with today's date
    just because the summaries are fresh.
    """

    stats: dict[str, Any] = {
        "with_summary": 0,
        "with_summary_en": 0,
        "with_summary_id": 0,
        "truncated": 0,
        "rejected_disambiguation": 0,
        "rejected_untrusted": 0,
        "rejected_redirect": 0,
        "rejected_quality": 0,
        "missing_sitelink": 0,
        "summary_lang": {},
    }
    enriched: list[dict[str, Any]] = []

    for record in records:
        qid = str(record.get("id", ""))
        links = sitelinks.get(qid) or {}
        if not links:
            stats["missing_sitelink"] += 1

        bundles: dict[str, dict[str, Any]] = {}
        wikipedia_sources: list[dict[str, Any]] = []

        for lang in LANG_PREFERENCE:
            title = links.get(lang)
            if not title:
                continue
            lang_summaries = summaries.get(lang) or {}
            lookup_title = title
            entry = lang_summaries.get(title)
            if entry is None:
                # The sitelink title can be unfetchable while the article
                # exists under the record's own name (Fate/stay night).
                name = str(record.get("name") or "")
                if name and name != title:
                    entry = lang_summaries.get(name)
                    lookup_title = name
            if entry is None:
                continue
            if entry.get("disambiguation"):
                stats["rejected_disambiguation"] += 1
                continue
            # A redirect means the article we got is not the one we looked up;
            # it may be a broader topic, so demand a stronger match.
            redirected = (
                str(entry.get("title", "")).strip().lower() != str(lookup_title).strip().lower()
            )
            if not summary_is_trustworthy(
                entry.get("extract", ""),
                str(record.get("name", "")),
                int(record.get("year") or 0),
                title=lookup_title,
                threshold=0.75 if redirected else 0.5,
            ):
                stats["rejected_untrusted"] += 1
                if redirected:
                    stats["rejected_redirect"] = stats.get("rejected_redirect", 0) + 1
                continue

            text, truncated = _trim_summary_with_flag(entry.get("extract", ""))
            if not summary_looks_publishable(
                text, str(record.get("name", "")), str(entry.get("title", ""))
            ):
                stats["rejected_quality"] += 1
                continue
            bundles[lang] = {
                "text": text,
                "truncated": truncated,
                "source": {
                    "title": entry["title"],
                    "url": entry["url"],
                    "lang": entry["lang"],
                    "license": WIKIPEDIA_LICENSE,
                    "retrievedAt": retrieved_at,
                },
            }
            wikipedia_sources.append(
                wikipedia_source(
                    entry["title"], entry["lang"], entry["url"], retrieved_at, live=live
                )
            )
            lang_counts = stats["summary_lang"]
            lang_counts[lang] = lang_counts.get(lang, 0) + 1
            if truncated:
                stats["truncated"] += 1

        sources: list[dict[str, Any]] = [
            wikidata_source(qid, wikidata_retrieved_at or retrieved_at, live=live)
        ]
        sources.extend(wikipedia_sources)

        updated = dict(record)
        if bundles:
            updated["summaries"] = bundles
            stats["with_summary"] += 1
            if "en" in bundles:
                stats["with_summary_en"] += 1
            if "id" in bundles:
                stats["with_summary_id"] += 1

        enriched.append(attach_sources(updated, sources))

    return enriched, stats
