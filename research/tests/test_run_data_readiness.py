"""Tests for the data readiness orchestrator.

The orchestrator must never touch its input file, must never publish a candidate
that fails the contract or the coverage gate, and must never label cached data
as freshly fetched.  All guarantees are asserted against real files.
"""

import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import unittest
import urllib.parse

from research.run_data_readiness import main, run


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sample_summary(extract: str = "Pong is a 1972 sports video game.") -> dict:
    return {
        "title": "Pong",
        "extract": extract,
        "url": "https://en.wikipedia.org/wiki/Pong",
        "lang": "en",
        "disambiguation": False,
    }


RECORDS = [
    {
        "id": "Q1",
        "name": "Pong",
        "slug": "pong",
        "year": 1972,
        "description": "1972 video game",
        "firstRelease": "1972-11-29",
        "genres": ["Sports"],
        "themes": [],
        "developers": [],
        "publishers": [],
        "platforms": ["Arcade"],
        "series": [],
    }
]


def fake_sparql(entries):
    """SPARQL runner stub: entries = {qid: {"en": title, "id": title}}."""

    def runner(_query: str):
        bindings = []
        for qid, langs in entries.items():
            binding = {"game": {"value": f"http://www.wikidata.org/entity/{qid}"}}
            if langs.get("en"):
                binding["enArticle"] = {
                    "value": "https://en.wikipedia.org/wiki/"
                    + urllib.parse.quote(langs["en"].replace(" ", "_"))
                }
            if langs.get("id"):
                binding["idArticle"] = {
                    "value": "https://id.wikipedia.org/wiki/"
                    + urllib.parse.quote(langs["id"].replace(" ", "_"))
                }
            bindings.append(binding)
        return {"results": {"bindings": bindings}}

    return runner


def fake_http(entries):
    """Wikipedia API stub.

    entries = {title: {"extract": str, "title": str?, "disambiguation": bool?,
    "missing": bool?, "to": str?}}; "to" simulates a redirect to another title.
    """

    def getter(url: str):
        query = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
        requested = query["titles"][0].split("|")
        pages = []
        redirects = []
        for title in requested:
            spec = entries.get(title)
            if spec is None or spec.get("missing"):
                pages.append({"title": title, "missing": ""})
                continue
            target = spec.get("to")
            if target:
                redirects.append({"from": title, "to": target})
                spec = entries.get(target, spec)
            page = {
                "pageid": 1,
                "title": spec.get("title", target or title),
                "extract": spec["extract"],
            }
            if spec.get("disambiguation"):
                page["pageprops"] = {"disambiguation": ""}
            pages.append(page)
        payload = {"query": {"pages": pages}}
        if redirects:
            payload["query"]["redirects"] = redirects
        return payload

    return getter


class RunTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.input = self.tmp / "games.json"
        write_json(self.input, RECORDS)
        self.output = self.tmp / "enriched" / "games.json"
        self.report = self.tmp / "enriched" / "readiness.json"
        self.cache = self.tmp / "cache"

    def run_kwargs(self, **overrides):
        kwargs = {
            "retrieved_at": "2026-10-19",
            "offline": True,
            "sitelinks": {"Q1": {"en": "Pong"}},
            "summaries": {"en": {"Pong": sample_summary()}},
        }
        kwargs.update(overrides)
        return kwargs

    def invoke(self, **overrides):
        return run(self.input, self.output, self.report, self.cache, **self.run_kwargs(**overrides))

    def live_invoke(self, **overrides):
        """A run that really fetches, through injected network stubs."""
        kwargs = {
            "offline": False,
            "sitelinks": None,
            "summaries": None,
            "retrieved_at": "2026-10-19",
            "query_runner": fake_sparql({"Q1": {"en": "Pong"}}),
            "http_get": fake_http({"Pong": {"extract": "Pong is a 1972 sports video game."}}),
        }
        kwargs.update(overrides)
        return run(self.input, self.output, self.report, self.cache, **kwargs)

    def test_input_file_is_never_modified(self):
        before = digest(self.input)
        self.invoke()
        self.assertEqual(digest(self.input), before)

    def test_writes_valid_catalog_with_sources_and_summary(self):
        report = self.invoke()
        data = read_json(self.output)
        self.assertEqual(len(data), 1)
        self.assertTrue(data[0]["sources"])
        self.assertEqual(
            data[0]["summaries"]["en"]["text"], "Pong is a 1972 sports video game."
        )
        self.assertTrue(report["valid"])
        self.assertEqual(report["record_count"], 1)

    def test_offline_mode_marks_provenance_as_snapshot(self):
        self.invoke(offline=True, sitelinks={}, summaries={}, allow_partial=True)
        data = read_json(self.output)
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "offline-snapshot")

    def test_live_fetch_marks_provenance_as_live(self):
        report = self.live_invoke()
        data = read_json(self.output)
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "live")
        self.assertEqual(report["retrievalMode"], "live")
        self.assertEqual(report["retrievedAt"], "2026-10-19")
        self.assertEqual(read_json(self.cache / "meta.json"), {"retrievedAt": "2026-10-19", "mode": "live"})

    def test_cache_only_run_is_not_labelled_live(self):
        # H-2: a run with zero network requests must not stamp a fresh live date.
        self.live_invoke()

        def explosive(*_args, **_kwargs):
            raise AssertionError("network must not be used when the cache is complete")

        report = self.invoke(
            offline=False,
            sitelinks=None,
            summaries=None,
            retrieved_at="2026-11-01",
            query_runner=explosive,
            http_get=explosive,
        )
        self.assertEqual(read_json(self.cache / "meta.json")["retrievedAt"], "2026-10-19")
        self.assertEqual(report["run_mode"], "live")  # requested live…
        self.assertEqual(report["retrievalMode"], "offline-snapshot")  # …but nothing was fetched
        self.assertEqual(report["retrievedAt"], "2026-10-19")
        data = read_json(self.output)
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "live")
        self.assertEqual(data[0]["sources"][0]["retrievedAt"], "2026-10-19")

    def test_offline_rerun_after_live_keeps_live_data_provenance(self):
        self.live_invoke()
        report = self.invoke(offline=True, retrieved_at="2026-11-01", sitelinks=None, summaries=None)
        data = read_json(self.output)
        self.assertEqual(data[0]["sources"][0]["retrievalMode"], "live")
        self.assertEqual(data[0]["sources"][0]["retrievedAt"], "2026-10-19")
        self.assertEqual(report["run_mode"], "offline")
        self.assertEqual(report["retrievalMode"], "offline-snapshot")
        self.assertEqual(report["retrievedAt"], "2026-10-19")

    def test_report_counts_coverage(self):
        report = self.invoke(sitelinks={}, summaries={}, allow_partial=True)
        self.assertEqual(report["coverage"]["records"], 1)
        self.assertEqual(report["coverage"]["with_summary"], 0)
        self.assertEqual(report["coverage"]["with_sources"], 1)

    def test_report_is_written_to_disk(self):
        self.invoke()
        payload = read_json(self.report)
        self.assertEqual(payload["coverage"]["with_summary"], 1)

    def test_ids_are_preserved_exactly(self):
        self.invoke()
        data = read_json(self.output)
        self.assertEqual([record["id"] for record in data], [record["id"] for record in RECORDS])

    def test_invalid_candidate_is_not_written(self):
        broken = [{**RECORDS[0], "slug": "Not Kebab"}]
        write_json(self.input, broken)
        with self.assertRaises(ValueError):
            self.invoke()
        self.assertFalse(self.output.exists())

    def test_cache_round_trip_is_used_when_offline_without_injection(self):
        # Seed the cache through a run with network stubs, then re-run offline
        # without any injection: the cache must reproduce the same result.
        self.live_invoke()
        self.output.unlink()
        report = self.invoke(offline=True, sitelinks=None, summaries=None)
        self.assertEqual(report["coverage"]["with_summary"], 1)

    # --- H-1: aliasing paths -------------------------------------------------

    def test_output_aliasing_input_is_refused_before_any_write(self):
        before = digest(self.input)
        with self.assertRaises(ValueError):
            run(self.input, self.input, self.report, self.cache, **self.run_kwargs())
        self.assertEqual(digest(self.input), before)
        self.assertFalse(self.report.exists())

    def test_report_aliasing_output_is_refused(self):
        with self.assertRaises(ValueError):
            run(self.input, self.output, self.output, self.cache, **self.run_kwargs())

    def test_cache_aliasing_output_is_refused(self):
        with self.assertRaises(ValueError):
            run(self.input, self.output, self.report, self.output, **self.run_kwargs())

    def test_output_inside_the_cache_directory_is_refused(self):
        # Writing the candidate over a cache file would destroy resumability.
        with self.assertRaises(ValueError):
            run(
                self.input,
                self.cache / "sitelinks.json",
                self.report,
                self.cache,
                **self.run_kwargs(),
            )

    def test_baseline_date_is_used_for_wikidata_sources(self):
        report = self.invoke(baseline_retrieved_at="2026-10-12")
        data = read_json(self.output)
        kinds = {source["kind"]: source for source in data[0]["sources"]}
        self.assertEqual(kinds["wikidata"]["retrievedAt"], "2026-10-12")
        self.assertEqual(kinds["wikipedia"]["retrievedAt"], "2026-10-19")
        self.assertEqual(report["baselineRetrievedAt"], "2026-10-12")

    # --- C-1: coverage gate and cache corruption -----------------------------

    def test_empty_cache_offline_fails_the_coverage_gate(self):
        with self.assertRaises(ValueError) as caught:
            self.invoke(offline=True, sitelinks=None, summaries=None)
        self.assertIn("coverage", str(caught.exception))
        self.assertFalse(self.output.exists())
        self.assertFalse(self.report.exists())

    def test_allow_partial_waives_the_gate_and_is_recorded(self):
        report = self.invoke(offline=True, sitelinks=None, summaries=None, allow_partial=True)
        self.assertEqual(report["coverage"]["with_summary"], 0)
        self.assertFalse(report["gate"]["passed"])
        self.assertTrue(report["gate"]["partial_allowed"])
        self.assertTrue(report["valid"])

    def test_corrupt_sitelink_cache_is_refused(self):
        self.cache.mkdir(parents=True, exist_ok=True)
        (self.cache / "sitelinks.json").write_text("{not json", encoding="utf-8")
        with self.assertRaises(ValueError) as caught:
            self.invoke(offline=True, sitelinks=None, summaries=None, allow_partial=True)
        self.assertIn("cache", str(caught.exception).lower())
        self.assertFalse(self.output.exists())

    def test_corrupt_summary_cache_is_refused(self):
        self.cache.mkdir(parents=True, exist_ok=True)
        (self.cache / "summaries-en.json").write_text("[half-written", encoding="utf-8")
        with self.assertRaises(ValueError):
            self.invoke(offline=True, sitelinks=None, summaries=None, allow_partial=True)

    def test_bom_encoded_cache_files_are_read(self):
        # M-2: PowerShell 5.1 and Notepad write UTF-8 with a BOM.
        self.cache.mkdir(parents=True, exist_ok=True)
        (self.cache / "sitelinks.json").write_text(
            "\ufeff" + json.dumps({"Q1": {"en": "Pong"}}), encoding="utf-8"
        )
        (self.cache / "summaries-en.json").write_text(
            "\ufeff" + json.dumps({"Pong": sample_summary()}), encoding="utf-8"
        )
        report = self.invoke(offline=True, sitelinks=None, summaries=None)
        self.assertEqual(report["coverage"]["with_summary"], 1)

    def test_sitelink_cache_is_extended_for_new_qids(self):
        # M-2: a record missing from the sitelinks cache must be fetched, not
        # silently returned without a sitelink.
        second = {
            **RECORDS[0],
            "id": "Q2",
            "name": "Pong Two",
            "slug": "pong-two",
            "year": 1992,
            "description": "1992 video game",
            "firstRelease": "1992-12-31",
        }
        write_json(self.input, [RECORDS[0], second])
        self.cache.mkdir(parents=True, exist_ok=True)
        (self.cache / "sitelinks.json").write_text(json.dumps({"Q1": {"en": "Pong"}}), encoding="utf-8")
        (self.cache / "summaries-en.json").write_text(
            json.dumps({"Pong": sample_summary()}), encoding="utf-8"
        )
        report = self.live_invoke(
            query_runner=fake_sparql({"Q1": {"en": "Pong"}, "Q2": {"en": "Pong Two"}}),
            http_get=fake_http(
                {
                    "Pong": {"extract": "Pong is a 1972 sports video game."},
                    "Pong Two": {"extract": "Pong Two is a 1992 puzzle game sequel."},
                }
            ),
        )
        self.assertEqual(report["coverage"]["with_summary"], 2)
        self.assertIn("Q2", read_json(self.cache / "sitelinks.json"))

    def test_missing_sitelink_page_falls_back_to_record_name(self):
        # rec 9 (Fate/stay night): the sitelink title has no page, but the
        # article exists under the record's own name.
        report = self.live_invoke(
            query_runner=fake_sparql({"Q1": {"en": "Stay Night"}}),
            http_get=fake_http(
                {
                    "Stay Night": {"missing": True},
                    "Pong": {"extract": "Pong is a 1972 sports video game."},
                }
            ),
        )
        self.assertEqual(report["coverage"]["with_summary"], 1)
        data = read_json(self.output)
        self.assertEqual(data[0]["summaries"]["en"]["source"]["title"], "Pong")
        self.assertIn("Pong", read_json(self.cache / "summaries-en.json"))

    def test_injected_data_is_not_persisted_into_the_cache(self):
        self.invoke()
        self.assertFalse((self.cache / "sitelinks.json").exists())
        self.assertFalse((self.cache / "summaries-en.json").exists())
        self.assertFalse((self.cache / "meta.json").exists())

    def test_cli_refuses_paths_outside_the_project(self):
        code = main(
            [
                "--input",
                str(self.input),
                "--output",
                str(self.output),
                "--report",
                str(self.report),
                "--cache",
                str(self.cache),
                "--offline",
            ]
        )
        self.assertEqual(code, 1)
        self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
