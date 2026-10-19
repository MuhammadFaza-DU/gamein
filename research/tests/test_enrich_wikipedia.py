"""Tests for the Wikipedia enrichment stage.

`summaries` is keyed by language first (`summaries[lang][title]`) because the
English and Indonesian article for the same game can share the exact same
title, and a flat title key would silently collide.
"""

import unittest

from research.enrich_wikipedia import (
    MAX_SUMMARY_CHARS,
    _trim_summary,
    enrich_records,
    summary_is_trustworthy,
)

RECORD = {
    "id": "Q1",
    "name": "Pong",
    "year": 1972,
    "description": "1972 video game",
    "sources": [],
}


def summary(extract, *, title="Pong", lang="en", disambiguation=False, url="https://en.wikipedia.org/wiki/Pong"):
    return {
        "title": title,
        "extract": extract,
        "url": url,
        "lang": lang,
        "disambiguation": disambiguation,
    }


class SummaryGuardTests(unittest.TestCase):
    def test_accepts_extract_that_names_the_game(self):
        self.assertTrue(summary_is_trustworthy("Pong is a 1972 sports video game.", "Pong", 1972))

    def test_accepts_indonesian_extract(self):
        self.assertTrue(summary_is_trustworthy("Pong adalah permainan video tahun 1972.", "Pong", 1972))

    def test_rejects_unrelated_article(self):
        self.assertFalse(
            summary_is_trustworthy("This article is about a municipality in Thailand.", "Pong", 1972)
        )

    def test_rejects_extract_without_a_game_word(self):
        self.assertFalse(summary_is_trustworthy("Pong is a small island in the Pacific.", "Pong", 1972))

    def test_rejects_empty(self):
        self.assertFalse(summary_is_trustworthy("", "Pong", 1972))
        self.assertFalse(summary_is_trustworthy("   ", "Pong", 1972))

    def test_matches_name_ignoring_diacritics_and_punctuation(self):
        self.assertTrue(
            summary_is_trustworthy("Pokemon Red is a role-playing video game.", "Pokémon Red", 1996)
        )

    def test_accepts_simulator_without_the_word_game(self):
        self.assertTrue(
            summary_is_trustworthy(
                "X-Plane is a flight simulator developed by Laminar Research.", "X-Plane", 1993
            )
        )

    def test_accepts_name_with_parenthetical_suffix(self):
        self.assertTrue(
            summary_is_trustworthy(
                "Medal of Honor is a 1999 first-person shooter video game.",
                "Medal of Honor (permainan video 1999)",
                1999,
            )
        )

    def test_accepts_romanised_record_name_when_title_matches(self):
        self.assertTrue(
            summary_is_trustworthy(
                "Golden Axe is a 1989 beat 'em up video game developed by Sega.",
                "Gooruden Akkusu",
                1989,
                title="Golden Axe",
            )
        )

    def test_rejects_when_neither_name_nor_title_matches(self):
        self.assertFalse(
            summary_is_trustworthy(
                "Asteroids is a 1979 multidirectional shooter video game.",
                "Pong",
                1972,
                title="Pong",
            )
        )

    def test_accepts_numeric_title(self):
        self.assertTrue(
            summary_is_trustworthy(
                "1942 is a 1984 vertically scrolling shooter video game developed by Capcom.",
                "1942",
                1984,
            )
        )

    def test_accepts_initialism_title(self):
        self.assertTrue(
            summary_is_trustworthy(
                "F.E.A.R. First Encounter Assault Recon is a 2005 first-person shooter video game.",
                "F.E.A.R.",
                2005,
            )
        )

    def test_accepts_title_made_only_of_stopwords_and_a_number(self):
        self.assertTrue(
            summary_is_trustworthy(
                "24: The Game is a 2006 third-person shooter video game developed by SCEE.",
                "24: The Game",
                2006,
            )
        )

    def test_rejects_redirected_broader_article(self):
        self.assertFalse(
            summary_is_trustworthy(
                "Five Nights at Freddy's is an American video game series and media franchise "
                "created by Scott Cawthon. Each game is set in a different location connected to a "
                "fictional pizza restaurant franchise called \"Freddy Fazbear's Pizza\".",
                "Freddy Fazbear's Pizzeria Simulator",
                2017,
                title="Freddy Fazbear's Pizzeria Simulator",
                threshold=0.75,
            )
        )

    def test_accepts_redirect_when_the_match_is_strong(self):
        self.assertTrue(
            summary_is_trustworthy(
                "Pokémon Red, Blue, and Yellow are role-playing video games developed by Game Freak.",
                "Pokémon Yellow",
                1998,
                title="Pokémon Yellow",
                threshold=0.75,
            )
        )


class SummaryGuardRegressionTests(unittest.TestCase):
    """Regressions for reviewer finding H-3 (substring matching)."""

    def test_does_not_match_word_inside_another_word(self):
        # "oni" is inside "Sonic": substring matching accepted the Sonic article
        # for the record "Oni".
        self.assertFalse(
            summary_is_trustworthy(
                "Sonic the Hedgehog is a 1991 platform game developed by Sonic Team and published by Sega.",
                "Oni",
                2001,
            )
        )

    def test_does_not_match_word_inside_another_word_with_title(self):
        self.assertFalse(
            summary_is_trustworthy(
                "Sonic the Hedgehog is a 1991 platform game developed by Sonic Team.",
                "Oni",
                2001,
                title="Oni (video game)",
            )
        )

    def test_game_word_does_not_match_inside_gameplay(self):
        # "game" is inside "gameplay" and "gamers"; whole-word matching must not
        # treat those as game-medium words.
        self.assertFalse(
            summary_is_trustworthy(
                "Pong is a gameplay phenomenon played by gamers around the world.",
                "Pong",
                1972,
            )
        )

    def test_single_token_name_does_not_require_the_year(self):
        # Measured decision (reviewer finding H-3, second half): 20 correct
        # records (Tetris, Minesweeper, …) have no year token in their extracts,
        # and some catalog years are themselves wrong (Fable 2007 vs article
        # 2004), so the year must not be a hard gate.
        self.assertTrue(
            summary_is_trustworthy(
                "Tetris is a puzzle video game created by Alexey Pajitnov in the mid-1980s.",
                "Tetris",
                1984,
            )
        )


class TrimTests(unittest.TestCase):
    def test_short_text_is_kept_verbatim(self):
        self.assertEqual(_trim_summary("Pong is a game."), "Pong is a game.")

    def test_sentence_boundary_uses_the_full_window(self):
        # The boundary pair (".", " ") may end exactly at max_chars; cutting one
        # character earlier would silently fall back to a much earlier sentence.
        text = "A" * 1998 + ". " + "B" * 100
        trimmed = _trim_summary(text)
        self.assertTrue(trimmed.endswith("."))
        self.assertEqual(len(trimmed), 1999)

    def test_ellipsis_fallback_never_exceeds_cap(self):
        text = "Pong " * 800  # no sentence boundary anywhere
        trimmed = _trim_summary(text)
        self.assertTrue(trimmed.endswith("…"))
        self.assertLessEqual(len(trimmed), MAX_SUMMARY_CHARS)

    def test_single_long_word_never_exceeds_cap(self):
        trimmed = _trim_summary("x" * 5000)
        self.assertTrue(trimmed.endswith("…"))
        self.assertLessEqual(len(trimmed), MAX_SUMMARY_CHARS)


class NameFallbackTests(unittest.TestCase):
    """Reviewer recommendation 9: fall back to the record name.

    Wikidata's sitelink for Fate/stay night is "Stay Night", which the API has
    no page for, while the article exists under the record's own name.
    """

    FATE = {
        "id": "Q857823",
        "name": "Fate/stay night",
        "year": 2004,
        "description": "2004 video game",
        "sources": [],
    }
    FATE_EXTRACT = "Fate/Stay Night is a Japanese visual novel game developed by Type-Moon."
    FATE_SUMMARY = summary(
        FATE_EXTRACT, title="Fate/Stay Night", url="https://en.wikipedia.org/wiki/Fate/Stay_Night"
    )

    def test_falls_back_to_summary_keyed_by_record_name(self):
        records, stats = enrich_records(
            [dict(self.FATE)],
            {"Q857823": {"en": "Stay Night"}},
            {"en": {"Fate/stay night": self.FATE_SUMMARY}},
            "2026-10-19",
        )
        self.assertEqual(records[0]["summaries"]["en"]["source"]["title"], "Fate/Stay Night")
        self.assertEqual(stats["with_summary"], 1)

    def test_sitelink_title_entry_wins_over_name_fallback(self):
        records, _ = enrich_records(
            [dict(self.FATE)],
            {"Q857823": {"en": "Stay Night"}},
            {
                "en": {
                    "Stay Night": summary(
                        "Stay Night is a 2004 adventure game developed by Type-Moon.",
                        title="Stay Night",
                    ),
                    "Fate/stay night": self.FATE_SUMMARY,
                }
            },
            "2026-10-19",
        )
        self.assertEqual(records[0]["summaries"]["en"]["source"]["title"], "Stay Night")

    def test_rejected_sitelink_entry_does_not_trigger_name_fallback(self):
        # Fallback scope: only a *missing* sitelink page, not a rejected one.
        records, stats = enrich_records(
            [dict(self.FATE)],
            {"Q857823": {"en": "Stay Night"}},
            {
                "en": {
                    "Stay Night": summary("This page is about a municipality in Norway."),
                    "Fate/stay night": self.FATE_SUMMARY,
                }
            },
            "2026-10-19",
        )
        self.assertNotIn("summaries", records[0])
        self.assertEqual(stats["rejected_untrusted"], 1)

    def test_name_fallback_uses_the_name_as_the_lookup_title(self):
        # The entry title matches the record name (case-insensitively), so this
        # is not a redirect and the normal 0.5 threshold applies.
        records, stats = enrich_records(
            [dict(self.FATE)],
            {"Q857823": {"en": "Stay Night"}},
            {
                "en": {
                    "Fate/stay night": summary(
                        "Fate Stay Night is a visual novel game about a war.", title="Fate/Stay Night"
                    )
                }
            },
            "2026-10-19",
        )
        self.assertEqual(stats["with_summary"], 1)
        self.assertEqual(records[0]["summaries"]["en"]["source"]["title"], "Fate/Stay Night")


class EnrichTests(unittest.TestCase):
    def test_adds_summary_and_both_sources(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong"}},
            {"en": {"Pong": summary("Pong is a 1972 sports video game developed by Atari.")}},
            "2026-10-19",
        )
        record = records[0]
        self.assertEqual(
            record["summaries"]["en"]["text"],
            "Pong is a 1972 sports video game developed by Atari.",
        )
        self.assertFalse(record["summaries"]["en"]["truncated"])
        self.assertEqual(record["summaries"]["en"]["source"]["license"], "CC BY-SA 4.0")
        self.assertEqual([source["kind"] for source in record["sources"]], ["wikidata", "wikipedia"])
        self.assertEqual(stats["with_summary"], 1)

    def test_rejects_disambiguation_page(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong"}},
            {"en": {"Pong": summary("Pong may refer to:", disambiguation=True)}},
            "2026-10-19",
        )
        self.assertNotIn("summaries", records[0])
        self.assertEqual([s["kind"] for s in records[0]["sources"]], ["wikidata"])
        self.assertEqual(stats["rejected_disambiguation"], 1)

    def test_rejects_untrusted_extract(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong"}},
            {"en": {"Pong": summary("A municipality in Thailand.")}},
            "2026-10-19",
        )
        self.assertNotIn("summaries", records[0])
        self.assertEqual(stats["rejected_untrusted"], 1)

    def test_keeps_both_languages_when_both_are_trustworthy(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong", "id": "Pong"}},
            {
                "en": {"Pong": summary("Pong is a 1972 sports video game.")},
                "id": {"Pong": summary("Pong adalah permainan video 1972.", lang="id", url="id-url")},
            },
            "2026-10-19",
        )
        summaries = records[0]["summaries"]
        self.assertEqual(sorted(summaries), ["en", "id"])
        self.assertEqual(summaries["id"]["source"]["url"], "id-url")
        self.assertEqual(stats["with_summary_en"], 1)
        self.assertEqual(stats["with_summary_id"], 1)

    def test_records_a_wikipedia_source_for_every_language(self):
        records, _ = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong", "id": "Pong"}},
            {
                "en": {"Pong": summary("Pong is a 1972 sports video game.")},
                "id": {"Pong": summary("Pong adalah permainan video 1972.", lang="id", url="id-url")},
            },
            "2026-10-19",
        )
        wikipedia = [s for s in records[0]["sources"] if s["kind"] == "wikipedia"]
        self.assertEqual([s["lang"] for s in wikipedia], ["en", "id"])

    def test_indonesian_survives_when_english_is_untrusted(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong", "id": "Pong"}},
            {
                "en": {"Pong": summary("A municipality in Thailand.")},
                "id": {"Pong": summary("Pong adalah permainan video 1972.", lang="id", url="id-url")},
            },
            "2026-10-19",
        )
        self.assertEqual(sorted(records[0]["summaries"]), ["id"])
        self.assertEqual(stats["with_summary_id"], 1)
        self.assertEqual(stats["with_summary_en"], 0)

    def test_missing_sitelink_is_counted_and_keeps_wikidata_source(self):
        records, stats = enrich_records([dict(RECORD)], {}, {}, "2026-10-19")
        self.assertEqual(stats["missing_sitelink"], 1)
        self.assertEqual([s["kind"] for s in records[0]["sources"]], ["wikidata"])

    def test_does_not_change_record_count_or_ids(self):
        records, _ = enrich_records(
            [dict(RECORD), {**RECORD, "id": "Q2", "name": "Other", "year": 1990}],
            {},
            {},
            "2026-10-19",
        )
        self.assertEqual([r["id"] for r in records], ["Q1", "Q2"])

    def test_summary_is_capped_at_sentence_boundary_and_flagged(self):
        long_text = ("Pong is a 1972 sports video game. " * 200).strip()
        records, stats = enrich_records(
            [dict(RECORD)], {"Q1": {"en": "Pong"}}, {"en": {"Pong": summary(long_text)}}, "2026-10-19"
        )
        text = records[0]["summaries"]["en"]["text"]
        self.assertLessEqual(len(text), MAX_SUMMARY_CHARS)
        self.assertTrue(text.endswith("."))
        self.assertTrue(records[0]["summaries"]["en"]["truncated"])
        self.assertEqual(stats["truncated"], 1)

    def test_does_not_mutate_input_records(self):
        original = dict(RECORD)
        enrich_records(
            [original],
            {"Q1": {"en": "Pong"}},
            {"en": {"Pong": summary("Pong is a 1972 sports video game.")}},
            "2026-10-19",
        )
        self.assertNotIn("summaries", original)
        self.assertEqual(original["sources"], [])

    def test_wikidata_source_uses_the_baseline_date_not_the_summary_date(self):
        # The metadata backbone comes from an earlier import; stamping it with
        # the summary fetch date would be a false provenance claim.
        records, _ = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong"}},
            {"en": {"Pong": summary("Pong is a 1972 sports video game.")}},
            "2026-10-19",
            wikidata_retrieved_at="2026-10-12",
        )
        kinds = {source["kind"]: source for source in records[0]["sources"]}
        self.assertEqual(kinds["wikidata"]["retrievedAt"], "2026-10-12")
        self.assertEqual(kinds["wikipedia"]["retrievedAt"], "2026-10-19")


if __name__ == "__main__":
    unittest.main()
