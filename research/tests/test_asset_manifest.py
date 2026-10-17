import unittest

from research.build_asset_manifest import build_asset_manifest


def fixture_records():
    return [
        {
            "id": "Q1",
            "name": "First Game",
            "slug": "first-game",
            "year": 1984,
            "description": "A game.",
            "genres": [],
            "themes": [],
            "developers": [],
            "publishers": [],
            "platforms": [],
            "series": [],
            "sources": [],
        },
        {
            "id": "Q2",
            "name": "Second Game",
            "slug": "second-game",
            "year": 2002,
            "description": "Another game.",
            "genres": ["Puzzle"],
            "themes": [],
            "developers": [],
            "publishers": [],
            "platforms": [],
            "series": [],
            "sources": [],
        },
    ]


class AssetManifestTests(unittest.TestCase):
    def test_manifest_has_one_planned_procedural_asset_per_record(self):
        manifest = build_asset_manifest(fixture_records())

        self.assertEqual(manifest["recordCount"], 2)
        self.assertEqual(len(manifest["assets"]), 2)
        for key, entry in manifest["assets"].items():
            self.assertEqual(entry["assetKey"], key)
            self.assertEqual(entry["strategy"], "procedural")
            self.assertEqual(entry["status"], "planned")
            self.assertIn("sourceRecordId", entry)
            self.assertIn("altTextInput", entry)
            self.assertNotIn("file", entry)

    def test_duplicate_asset_keys_are_rejected(self):
        records = fixture_records()
        records[1]["slug"] = records[0]["slug"]

        with self.assertRaisesRegex(ValueError, "duplicate"):
            build_asset_manifest(records)

    def test_only_procedural_planned_entries_are_accepted(self):
        manifest = build_asset_manifest(fixture_records())
        self.assertTrue(all(entry["strategy"] == "procedural" for entry in manifest["assets"].values()))
        self.assertTrue(all(entry["status"] == "planned" for entry in manifest["assets"].values()))

    def test_manifest_preserves_title_and_year_for_alt_text_input(self):
        manifest = build_asset_manifest(fixture_records())
        first = manifest["assets"]["first-game"]

        self.assertEqual(first["title"], "First Game")
        self.assertEqual(first["year"], 1984)
        self.assertEqual(first["altTextInput"], "First Game (1984)")

    def test_existing_image_file_references_are_not_claimed(self):
        manifest = build_asset_manifest(fixture_records())
        for entry in manifest["assets"].values():
            self.assertFalse(any(key in entry for key in ("path", "file", "src", "url")))


if __name__ == "__main__":
    unittest.main()
