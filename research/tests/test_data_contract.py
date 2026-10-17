import copy
import unittest

from research.data_contract import (
    ARRAY_FIELDS,
    normalize_record,
    validate_catalog,
    validate_record,
)


def complete_record():
    return {
        "id": "Q123",
        "name": "Example Game",
        "slug": "example-game",
        "description": "A concise description.",
        "year": 1999,
        "firstRelease": "1999-05-07",
        "genres": ["Puzzle"],
        "themes": ["Mystery"],
        "developers": ["Example Studio"],
        "publishers": ["Example Publisher"],
        "platforms": ["PC"],
        "series": ["Example Series"],
        "steamAppId": 12345,
    }


class DataContractTests(unittest.TestCase):
    def test_normalization_keeps_complete_record_semantically_unchanged(self):
        record = complete_record()
        original = copy.deepcopy(record)

        normalized = normalize_record(record)

        self.assertEqual(normalized, original)
        self.assertIsNot(normalized, record)
        self.assertEqual(record, original)

    def test_missing_catalog_arrays_become_empty_lists(self):
        record = complete_record()
        for field in ARRAY_FIELDS:
            record.pop(field)

        normalized = normalize_record(record)

        for field in ARRAY_FIELDS:
            self.assertEqual(normalized[field], [])
        self.assertEqual(validate_record(record), [])

    def test_steam_app_id_is_optional(self):
        record = complete_record()
        record.pop("steamAppId")

        self.assertEqual(validate_record(record), [])
        self.assertNotIn("steamAppId", normalize_record(record))

    def test_missing_required_fields_are_reported(self):
        for field in ("id", "name", "slug", "year", "description", "firstRelease"):
            with self.subTest(field=field):
                record = complete_record()
                record.pop(field)
                errors = validate_record(record)
                self.assertTrue(any(field in error for error in errors), errors)

    def test_invalid_scalar_values_are_reported(self):
        invalid_values = {
            "year": "1999",
            "firstRelease": "07/05/1999",
        }
        for field, value in invalid_values.items():
            with self.subTest(field=field):
                record = complete_record()
                record[field] = value
                self.assertTrue(validate_record(record))

    def test_non_list_catalog_fields_are_reported(self):
        for field in ARRAY_FIELDS:
            with self.subTest(field=field):
                record = complete_record()
                record[field] = "not-a-list"
                errors = validate_record(record)
                self.assertTrue(any(field in error for error in errors), errors)

    def test_required_sources_reject_missing_locator_and_non_iso_retrieval_date(self):
        record = complete_record()
        record["sources"] = [{"kind": "wikidata", "retrievedAt": "17-10-2026"}]

        errors = validate_record(record, require_sources=True)

        self.assertTrue(any("valid id or http(s) url" in error for error in errors))
        self.assertTrue(any("retrievedAt" in error for error in errors))

    def test_catalog_report_exposes_duplicates_and_field_counts(self):
        first = complete_record()
        second = complete_record()
        second["name"] = "Other Game"
        second["slug"] = first["slug"]
        report = validate_catalog([first, second])

        self.assertEqual(report.record_count, 2)
        self.assertEqual(report.duplicate_ids, ["Q123"])
        self.assertEqual(report.duplicate_slugs, ["example-game"])
        self.assertEqual(report.field_counts["series"]["present"], 2)
        self.assertEqual(report.field_counts["series"]["missing"], 0)
        self.assertTrue(report.errors)

    def test_duplicate_ids_are_rejected_independently_of_slug_duplicates(self):
        first = complete_record()
        second = complete_record()
        second["slug"] = "other-game"

        report = validate_catalog([first, second])

        self.assertEqual(report.duplicate_ids, ["Q123"])
        self.assertEqual(report.duplicate_slugs, [])

    def test_duplicate_slugs_are_rejected_independently_of_id_duplicates(self):
        first = complete_record()
        second = complete_record()
        second["id"] = "Q124"

        report = validate_catalog([first, second])

        self.assertEqual(report.duplicate_ids, [])
        self.assertEqual(report.duplicate_slugs, ["example-game"])


if __name__ == "__main__":
    unittest.main()
