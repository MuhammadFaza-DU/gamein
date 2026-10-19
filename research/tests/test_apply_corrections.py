"""Tests for the curated corrections layer.

`data/games.json` stays frozen, so every correction lives in
`research/corrections/*.json` and is applied here with the same validation the
catalog itself must satisfy.
"""

import copy
import json
from pathlib import Path
import shutil
import tempfile
import unittest

from research.apply_corrections import apply_corrections, load_corrections, run

ROOT = Path(__file__).resolve().parents[2]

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
    },
    {
        "id": "Q2",
        "name": "Wordle",
        "slug": "wordle",
        "year": 2021,
        "description": "2021 video game",
        "firstRelease": "2021-10-01",
        "genres": [],
        "themes": [],
        "developers": [],
        "publishers": [],
        "platforms": ["Browser"],
        "series": [],
    },
    {
        "id": "Q3",
        "name": "Fable",
        "slug": "fable",
        "year": 2004,
        "description": "2004 action role-playing video game",
        "firstRelease": "2004-09-14",
        "genres": ["RPG"],
        "themes": [],
        "developers": [],
        "publishers": [],
        "platforms": ["Xbox"],
        "series": [],
    },
]

BROKEN_YEAR = [
    RECORDS[0],
    RECORDS[1],
    {**RECORDS[2], "year": 2007, "description": "2004 video game", "firstRelease": "2007-12-04"},
]


def genres_for(qid, genres):
    return {qid: {"genres": genres, "evidence": "test evidence"}}


def years_for(qid, **entry):
    return {qid: entry}


class GenreCorrectionTests(unittest.TestCase):
    def test_fills_a_record_without_genres(self):
        corrected, stats = apply_corrections(RECORDS, genres_for("Q2", ["Puzzle"]), {})
        record = {item["id"]: item for item in corrected}["Q2"]
        self.assertEqual(record["genres"], ["Puzzle"])
        self.assertEqual(stats["genres_applied"], 1)

    def test_rejects_unknown_record(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, genres_for("Q999", ["Puzzle"]), {})

    def test_rejects_non_canonical_genre(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, genres_for("Q2", ["Block Breaker"]), {})

    def test_rejects_duplicate_genres(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, genres_for("Q2", ["Puzzle", "Puzzle"]), {})

    def test_rejects_overwriting_an_existing_genre_list(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, genres_for("Q1", ["Puzzle"]), {})

    def test_rejects_empty_genre_list(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, genres_for("Q2", []), {})

    def test_refuses_when_a_record_is_still_without_genres(self):
        with self.assertRaises(ValueError):
            apply_corrections(RECORDS, {}, {})


class YearCorrectionTests(unittest.TestCase):
    def test_align_description_keeps_the_year(self):
        corrected, _ = apply_corrections(
            RECORDS,
            genres_for("Q2", ["Puzzle"]),
            years_for("Q2", action="align-description", description="2021 word game"),
        )
        record = {item["id"]: item for item in corrected}["Q2"]
        self.assertEqual(record["year"], 2021)
        self.assertEqual(record["description"], "2021 word game")

    def test_fix_year_replaces_year_and_clears_unverified_date(self):
        corrected, _ = apply_corrections(
            BROKEN_YEAR,
            genres_for("Q2", ["Puzzle"]),
            years_for("Q3", action="fix-year", year=2004, description="2004 action role-playing video game"),
        )
        record = {item["id"]: item for item in corrected}["Q3"]
        self.assertEqual(record["year"], 2004)
        self.assertIsNone(record["firstRelease"])
        self.assertEqual(record["description"], "2004 action role-playing video game")

    def test_rejects_unknown_action(self):
        with self.assertRaises(ValueError):
            apply_corrections(
                RECORDS,
                genres_for("Q2", ["Puzzle"]),
                years_for("Q2", action="rewrite-everything", description="2021 video game"),
            )

    def test_rejects_description_that_contradicts_the_year(self):
        with self.assertRaises(ValueError):
            apply_corrections(
                RECORDS,
                genres_for("Q2", ["Puzzle"]),
                years_for("Q2", action="align-description", description="2019 word game"),
            )

    def test_rejects_fix_year_without_an_integer_year(self):
        with self.assertRaises(ValueError):
            apply_corrections(
                BROKEN_YEAR,
                genres_for("Q2", ["Puzzle"]),
                years_for("Q3", action="fix-year", year="2004", description="2004 video game"),
            )

    def test_rejects_a_dataset_that_still_has_a_year_mismatch(self):
        with self.assertRaises(ValueError):
            apply_corrections(BROKEN_YEAR, genres_for("Q2", ["Puzzle"]), {})

    def test_allows_a_later_year_that_describes_a_range_or_related_game(self):
        records = [
            {**RECORDS[0], "id": "Q9", "name": "Need for Speed: World", "slug": "nfs-world",
             "year": 2010, "firstRelease": "2010-07-20",
             "description": "2010 to 2015 massively multiplayer online racing video game"}
        ]
        corrected, _ = apply_corrections(records, {}, {})
        self.assertEqual(corrected[0]["description"], records[0]["description"])

    def test_does_not_mutate_the_input_records(self):
        before = copy.deepcopy(BROKEN_YEAR)
        apply_corrections(
            BROKEN_YEAR,
            genres_for("Q2", ["Puzzle"]),
            years_for("Q3", action="fix-year", year=2004, description="2004 video game"),
        )
        self.assertEqual(BROKEN_YEAR, before)


class RealCorrectionsTests(unittest.TestCase):
    """The shipped correction files must fix the real dataset completely."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_real_corrections_leave_no_gap_and_no_year_mismatch(self):
        stats = run(
            ROOT / "data/games.json",
            self.tmp / "games.json",
            ROOT / "research/corrections",
        )
        self.assertEqual(stats["genres_applied"], 40)
        self.assertEqual(stats["years_applied"], 34)

        records = json.loads((self.tmp / "games.json").read_text(encoding="utf-8"))
        self.assertEqual(len(records), 1496)
        self.assertEqual([record["id"] for record in records if not record["genres"]], [])

    def test_shipped_corrections_cover_72_distinct_records(self):
        genres, years = load_corrections(ROOT / "research/corrections")
        self.assertEqual(len(genres), 40)
        self.assertEqual(len(years), 34)
        # Two records need both a genre and a year fix (WWE '12, Temple Run 2).
        self.assertEqual(len(set(genres) | set(years)), 72)


if __name__ == "__main__":
    unittest.main()
