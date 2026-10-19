"""Tests for the fixture exporter.

The exporter exists so the fixture cannot drift from the dataset by hand.  The
tests therefore focus on the guards: wrong licence, non-Wikipedia URL, unknown
record, and the fields that must not be touched.
"""

import unittest

from research.export_fixture import export_fixture

FIXTURE_RECORD = {
    "id": "Q1",
    "name": "Pong",
    "description": "1972 video game",
    "genres": ["Sports"],
    "platforms": ["Arcade"],
    "firstRelease": "1972-11-29",
    "year": 1972,
    "themes": ["Sports"],
    "slug": "pong",
    "developers": ["Atari"],
    "publishers": ["Atari"],
    "series": [],
    "sources": [{"kind": "wikidata", "id": "Q1", "url": "https://www.wikidata.org/wiki/Q1"}],
}


def bundle(text="Pong is a 1972 sports video game.", *, lang="en", license="CC BY-SA 4.0", url=None, truncated=False):
    return {
        "text": text,
        "truncated": truncated,
        "source": {
            "title": "Pong",
            "url": url or f"https://{lang}.wikipedia.org/wiki/Pong",
            "lang": lang,
            "license": license,
            "retrievedAt": "2026-10-19",
        },
    }


def dataset_record(**overrides):
    record = {
        "id": "Q1",
        "name": "Pong",
        "year": 1972,
        "summaries": {"en": bundle()},
        "sources": [
            {
                "kind": "wikidata",
                "id": "Q1",
                "url": "https://www.wikidata.org/wiki/Q1",
                "retrievedAt": "2026-10-12",
                "retrievalMode": "live",
                "license": "CC0",
            },
            {
                "kind": "wikipedia",
                "id": "Pong",
                "url": "https://en.wikipedia.org/wiki/Pong",
                "lang": "en",
                "retrievedAt": "2026-10-19",
                "retrievalMode": "live",
                "license": "CC BY-SA 4.0",
            },
        ],
    }
    record.update(overrides)
    return record


class ExportFixtureTests(unittest.TestCase):
    def test_copies_summaries_and_sources(self):
        exported = export_fixture([dict(FIXTURE_RECORD)], [dataset_record()])
        self.assertEqual(exported[0]["summaries"]["en"]["text"], "Pong is a 1972 sports video game.")
        self.assertEqual(exported[0]["sources"][0]["retrievalMode"], "live")

    def test_keeps_every_other_field_untouched(self):
        exported = export_fixture([dict(FIXTURE_RECORD)], [dataset_record()])
        for key, value in FIXTURE_RECORD.items():
            if key == "sources":
                continue
            self.assertEqual(exported[0][key], value, key)

    def test_copies_both_languages(self):
        record = dataset_record(summaries={"en": bundle(), "id": bundle("Pong adalah permainan video.", lang="id")})
        exported = export_fixture([dict(FIXTURE_RECORD)], [record])
        self.assertEqual(sorted(exported[0]["summaries"]), ["en", "id"])

    def test_omits_summaries_when_the_dataset_has_none(self):
        exported = export_fixture([dict(FIXTURE_RECORD)], [dataset_record(summaries={})])
        self.assertNotIn("summaries", exported[0])

    def test_rejects_unknown_fixture_record(self):
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [dataset_record(id="Q2")])

    def test_rejects_wrong_license(self):
        record = dataset_record(summaries={"en": bundle(license="CC0")})
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_rejects_non_wikipedia_url(self):
        record = dataset_record(summaries={"en": bundle(url="https://example.com/Pong")})
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_rejects_language_key_that_disagrees_with_source(self):
        record = dataset_record(summaries={"en": bundle(lang="id")})
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_rejects_empty_summary_text(self):
        record = dataset_record(summaries={"en": bundle("   ")})
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_rejects_missing_truncated_flag(self):
        broken = bundle()
        del broken["truncated"]
        record = dataset_record(summaries={"en": broken})
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_rejects_record_without_sources(self):
        record = dataset_record(sources=[])
        with self.assertRaises(ValueError):
            export_fixture([dict(FIXTURE_RECORD)], [record])

    def test_is_idempotent(self):
        first = export_fixture([dict(FIXTURE_RECORD)], [dataset_record()])
        second = export_fixture(first, [dataset_record()])
        self.assertEqual(first, second)

    def test_does_not_mutate_the_inputs(self):
        fixture = [dict(FIXTURE_RECORD)]
        record = dataset_record()
        export_fixture(fixture, [record])
        self.assertNotIn("summaries", fixture[0])
        self.assertEqual(record["sources"][0]["retrievedAt"], "2026-10-12")

    def test_preserves_fixture_order(self):
        other = {**FIXTURE_RECORD, "id": "Q2", "slug": "other", "name": "Other"}
        exported = export_fixture(
            [dict(FIXTURE_RECORD), other],
            [dataset_record(id="Q2", name="Other"), dataset_record()],
        )
        self.assertEqual([r["id"] for r in exported], ["Q1", "Q2"])


if __name__ == "__main__":
    unittest.main()
