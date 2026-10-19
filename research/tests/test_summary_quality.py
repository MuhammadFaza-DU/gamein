"""Guard kualitas ringkasan: lead terpotong dan vandalisme harus ditolak.

Ditemukan dari audit data 2026-10-19: 13 dari 631 ringkasan Indonesia berakhir
di tengah kalimat (ekstrak Wikipedia terpotong), dan satu di antaranya memuat
vandalisme ("Game ini burik dan tidak sebagus RDR 2").
"""

import unittest

from research.enrich_wikipedia import enrich_records, summary_looks_publishable

RECORD = {
    "id": "Q1",
    "name": "Pong",
    "year": 1972,
    "description": "1972 video game",
    "sources": [],
}


def summary(extract, *, title="Pong", lang="en", disambiguation=False):
    return {
        "title": title,
        "extract": extract,
        "url": f"https://{lang}.wikipedia.org/wiki/Pong",
        "lang": lang,
        "disambiguation": disambiguation,
    }


class PublishableTests(unittest.TestCase):
    def test_accepts_complete_sentence(self):
        self.assertTrue(summary_looks_publishable("Pong is a 1972 sports video game.", "Pong", "Pong"))

    def test_rejects_lead_that_stops_mid_sentence(self):
        self.assertFalse(
            summary_looks_publishable(
                "Pong adalah permainan pertama dalam serial Baldur's Gate", "Pong", "Pong"
            )
        )

    def test_accepts_question_and_exclamation(self):
        self.assertTrue(summary_looks_publishable("Why is Pong famous?", "Pong", "Pong"))
        self.assertTrue(summary_looks_publishable("Pong is a game!", "Pong", "Pong"))

    def test_accepts_closing_quote(self):
        self.assertTrue(summary_looks_publishable('Pong is called "the first game."', "Pong", "Pong"))

    def test_rejects_editor_opinion(self):
        self.assertFalse(
            summary_looks_publishable(
                "Red Dead Redemption adalah permainan tahun 2010. Game ini burik dan tidak sebagus RDR 2.",
                "Red Dead Redemption",
                "Red Dead Redemption",
            )
        )

    def test_rejects_other_vandalism_markers(self):
        for marker in ("bapuk", "jelek", "sampah", "ribet", "ancur", "wtf"):
            text = f"Pong is a 1972 game. It is {marker} menurut saya."
            self.assertFalse(summary_looks_publishable(text, "Pong", "Pong"), marker)

    def test_marker_inside_the_game_name_is_not_vandalism(self):
        # A game can be named with a word that would otherwise read as abuse.
        self.assertTrue(
            summary_looks_publishable(
                "Sampah is a 2020 puzzle game about recycling.",
                "Sampah",
                "Sampah",
            )
        )

    def test_proper_noun_character_name_is_not_vandalism(self):
        # Noob Saibot is a Mortal Kombat character, not an insult.
        self.assertTrue(
            summary_looks_publishable(
                "Mortal Kombat II adds hidden characters such as Noob Saibot.",
                "Mortal Kombat II",
                "Mortal Kombat II",
            )
        )

    def test_lowercase_marker_is_vandalism(self):
        self.assertFalse(
            summary_looks_publishable(
                "Mortal Kombat II is a 1993 game with a noob roster.", "Mortal Kombat II", "Mortal Kombat II"
            )
        )

    def test_marker_must_be_a_whole_word(self):
        self.assertTrue(
            summary_looks_publishable("Pong is a game with a nooblike tutorial.", "Pong", "Pong")
        )

    def test_rejects_empty(self):
        self.assertFalse(summary_looks_publishable("   ", "Pong", "Pong"))


class EnrichQualityGateTests(unittest.TestCase):
    def test_truncated_indonesian_falls_back_to_english(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"en": "Pong", "id": "Pong"}},
            {
                "en": {"Pong": summary("Pong is a 1972 sports video game.")},
                "id": {
                    "Pong": summary(
                        "Pong adalah permainan video tahun 1972 yang dibuat oleh Atari",
                        lang="id",
                    )
                },
            },
            "2026-10-19",
        )
        self.assertEqual(sorted(records[0]["summaries"]), ["en"])
        self.assertEqual(stats["rejected_quality"], 1)

    def test_vandalised_lead_is_not_published(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"id": "Pong"}},
            {"id": {"Pong": summary("Pong adalah gim tahun 1972. Gim ini burik.", lang="id")}},
            "2026-10-19",
        )
        self.assertNotIn("summaries", records[0])
        self.assertEqual(stats["rejected_quality"], 1)

    def test_clean_indonesian_is_still_kept(self):
        records, stats = enrich_records(
            [dict(RECORD)],
            {"Q1": {"id": "Pong"}},
            {"id": {"Pong": summary("Pong adalah permainan video tahun 1972.", lang="id")}},
            "2026-10-19",
        )
        self.assertIn("id", records[0]["summaries"])
        self.assertEqual(stats["rejected_quality"], 0)

    def test_rejection_does_not_add_a_wikipedia_source(self):
        records, _ = enrich_records(
            [dict(RECORD)],
            {"Q1": {"id": "Pong"}},
            {"id": {"Pong": summary("Pong adalah gim tahun 1972. Gim ini burik.", lang="id")}},
            "2026-10-19",
        )
        self.assertEqual([s["kind"] for s in records[0]["sources"]], ["wikidata"])


if __name__ == "__main__":
    unittest.main()
