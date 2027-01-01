import unittest
from research.review_catalog import apply_review


class ReviewTests(unittest.TestCase):
    def test_only_verified_fields_are_changed(self):
        games = [{"id": "Q12", "slug": "test", "name": "example"}]
        change = dict(id="Q12", field="name", old="example", new="Example",
                      url="https://www.wikidata.org/wiki/Q12", checked="2027-01-01",
                      reason="Capitalization", edition="1990 edition")
        for bad in (dict(url=""), dict(id="Q13"), dict(old="other"),
                    dict(field="slug", old="test"), dict(edition=""), dict(checked="invalid")):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                apply_review(games, [change | bad])
        fixed = apply_review(games, [change])
        self.assertEqual(fixed[0]["name"], "Example")
        self.assertEqual(games[0]["name"], "example")

    def test_review_does_not_replace_old_quotes_or_erase_sources(self):
        games = [{"id": "Q1", "summaries": {"en": {"text": "Original"}}, "sources": [{"id": "Q1"}]}]
        evidence = dict(id="Q1", url="https://id.wikipedia.org/wiki/Test", checked="2026-12-29",
                        reason="Reviewed", edition="1982")
        for field, new in (("summaries", {"en": {"text": "Replacement"}}),
                           ("sources", [{"id": "Q2"}]), ("developers", ["  "])):
            with self.subTest(field=field), self.assertRaises(ValueError):
                apply_review(games, [dict(evidence, field=field, old=games[0].get(field), new=new)])

    def test_new_excerpt_requires_matching_source_language_and_title(self):
        game = {"id": "Q1", "sources": []}
        change = dict(id="Q1", field="summary.id", old=None, url="https://id.wikipedia.org/wiki/Test",
                      checked="2026-12-29", reason="Reviewed", edition="1982", title="Test",
                      new={"text": "Pengantar.", "truncated": True})
        with self.assertRaises(ValueError):
            apply_review([game], [dict(change, url="https://en.wikipedia.org/wiki/Test")])
        with self.assertRaises(ValueError):
            apply_review([game], [dict(change, title="Other")])
        result = apply_review([game], [change])[0]
        self.assertEqual(result["summaries"]["id"]["source"]["title"], "Test")
        self.assertEqual(result["sources"][0]["retrievedAt"], "2026-12-29")
        with self.assertRaises(ValueError):
            apply_review([result], [change])

    def test_preserves_source_date_and_mode_for_cached_material(self):
        change = dict(id="Q1", field="summary.en", old=None, title="Example",
                      url="https://en.wikipedia.org/wiki/Example", mode="snapshot",
                      retrieved="2026-10-18", checked="2026-12-29", reason="Verified", edition="1995",
                      new={"text": "Example.", "truncated": False})
        game = {"id": "Q1", "sources": []}
        result = apply_review([game], [change])[0]
        self.assertEqual(result["sources"][0]["retrievalMode"], "offline-snapshot")
        self.assertEqual(result["summaries"]["en"]["source"]["retrievedAt"], "2026-10-18")
        for invalid in (dict(mode="arbitrary"), dict(retrieved="2026-12-30"),
                        dict(field="firstRelease", new="2001-12-01")):
            with self.assertRaises(ValueError):
                apply_review([dict(game, year=1995)], [change | invalid])
