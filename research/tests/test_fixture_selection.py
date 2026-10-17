import unittest
import json
from pathlib import Path
from collections import Counter
import subprocess
import sys

from research.select_fixture import select_fixture
from research.tests.test_support import project_scratch, subprocess_environment


def balanced_records():
    records = []
    for decade in range(1950, 2030, 10):
        for offset in range(3):
            record = {
                "id": f"Q{decade}{offset}",
                "name": f"Game {decade}-{offset}",
                "slug": f"game-{decade}-{offset}",
                "description": "A fixture game.",
                "year": decade + offset,
                "firstRelease": f"{decade + offset}-01-01",
                "genres": ["Puzzle"],
                "themes": ["Mystery"] if offset else [],
                "developers": ["Studio"] if offset != 1 else [],
                "publishers": ["Publisher"],
                "platforms": ["PC"],
                "series": ["Series"] if offset == 2 else [],
                "sources": [
                    {
                        "kind": "wikidata",
                        "id": f"Q{decade}{offset}",
                        "url": f"https://www.wikidata.org/wiki/Q{decade}{offset}",
                        "retrievedAt": "2026-10-17",
                    }
                ],
            }
            if offset != 0:
                record["steamAppId"] = decade * 10 + offset
            records.append(record)
    return records


class FixtureSelectionTests(unittest.TestCase):
    def test_selects_exactly_three_records_per_decade_bucket_when_capacity_allows(self):
        records, manifest = select_fixture(balanced_records(), size=24)

        self.assertEqual(len(records), 24)
        self.assertEqual(set(manifest["decadeDistribution"].values()), {3})
        self.assertEqual(len({record["id"] for record in records}), 24)

    def test_selection_includes_metadata_variation_when_input_permits(self):
        records, manifest = select_fixture(balanced_records(), size=24)

        self.assertTrue(any("steamAppId" in record for record in records))
        self.assertTrue(any("steamAppId" not in record for record in records))
        self.assertTrue(any(not record["themes"] for record in records))
        self.assertGreater(manifest["optionalFieldCounts"]["developers"]["empty"], 0)

    def test_same_input_and_selector_version_produce_same_fixture_and_manifest(self):
        first = select_fixture(balanced_records(), size=24, selector_version="v1")
        second = select_fixture(balanced_records(), size=24, selector_version="v1")

        self.assertEqual(first, second)
        self.assertEqual(
            [record["id"] for record in first[0]],
            [record["id"] for record in second[0]],
        )

    def test_input_without_enough_records_for_strata_fails_clearly(self):
        records = balanced_records()[:-1]

        with self.assertRaisesRegex(ValueError, "requested fixture size"):
            select_fixture(records, size=24)

    def test_actual_dataset_preserves_shortages_and_caps_every_decade(self):
        source = json.loads(
            (Path(__file__).resolve().parents[2] / "data" / "games.json").read_text(
                encoding="utf-8"
            )
        )
        source_with_sources = [
            {
                **record,
                "sources": [
                    {
                        "kind": "wikidata",
                        "id": record["id"],
                        "url": f"https://www.wikidata.org/wiki/{record['id']}",
                        "retrievedAt": "2026-10-17",
                    }
                ],
            }
            for record in source
        ]

        records, manifest = select_fixture(source_with_sources)
        distribution = Counter(record["year"] // 10 * 10 for record in records)
        source_distribution = Counter(record["year"] // 10 * 10 for record in source)

        self.assertEqual(len(records), 21)
        self.assertEqual(distribution[1950], source_distribution[1950])
        self.assertEqual(distribution[1960], source_distribution[1960])
        self.assertEqual(
            distribution,
            Counter({1950: 2, 1960: 1, 1970: 3, 1980: 3, 1990: 3, 2000: 3, 2010: 3, 2020: 3}),
        )
        self.assertTrue(all(count <= 3 for count in distribution.values()))
        self.assertEqual(manifest["maxRecordsPerDecade"], 3)
        self.assertEqual(manifest["selectionCapacity"], 21)
        self.assertEqual(manifest["recordCount"], 21)
        self.assertEqual(len({record["id"] for record in records}), 21)
        self.assertTrue({record["id"] for record in records}.issubset({record["id"] for record in source}))

    def test_cli_default_size_generates_21_records(self):
        root = Path(__file__).resolve().parents[2]
        script = root / "research" / "select_fixture.py"
        with project_scratch("fixture-cli") as directory:
            input_path = directory / "input.json"
            source = json.loads((root / "data" / "games.json").read_text(encoding="utf-8"))
            source_with_sources = [
                {
                    **record,
                    "sources": [{
                        "kind": "wikidata",
                        "id": record["id"],
                        "url": f"https://www.wikidata.org/wiki/{record['id']}",
                        "retrievedAt": "2026-10-17",
                        "retrievalMode": "offline-snapshot",
                        "note": "Offline metadata preparation; source was not live re-fetched.",
                    }],
                }
                for record in source
            ]
            input_path.write_text(json.dumps(source_with_sources), encoding="utf-8")
            output_path = directory / "catalog.json"
            manifest_path = directory / "manifest.json"
            result = subprocess.run(
                [
                    sys.executable,
                    str(script),
                    "--input",
                    str(input_path),
                    "--output",
                    str(output_path),
                    "--manifest",
                    str(manifest_path),
                ],
                cwd=root,
                capture_output=True,
                text=True,
                env=subprocess_environment(directory),
                check=False,
            )

            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(len(json.loads(output_path.read_text(encoding="utf-8"))), 21)
            self.assertEqual(json.loads(manifest_path.read_text(encoding="utf-8"))["recordCount"], 21)

    def test_actual_dataset_rejects_request_above_true_input_capacity(self):
        source = json.loads(
            (Path(__file__).resolve().parents[2] / "data" / "games.json").read_text(
                encoding="utf-8"
            )
        )
        source_with_sources = [
            {
                **record,
                "sources": [
                    {
                        "kind": "wikidata",
                        "id": record["id"],
                        "url": f"https://www.wikidata.org/wiki/{record['id']}",
                        "retrievedAt": "2026-10-17",
                    }
                ],
            }
            for record in source
        ]

        with self.assertRaisesRegex(ValueError, "maximum capacity is 21"):
            select_fixture(source_with_sources, size=22)


if __name__ == "__main__":
    unittest.main()
