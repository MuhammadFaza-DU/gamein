import json
from pathlib import Path
import unittest

from research.report_phase0 import build_phase0_report
from research.tests.test_support import project_scratch


class Phase0ReportTests(unittest.TestCase):
    def test_report_contains_evidence_and_phase_boundary_statements(self):
        with project_scratch("phase0-report-evidence") as directory:
            root = Path(directory)
            catalog = root / "games.json"
            fixture = root / "catalog-21.json"
            catalog_manifest = root / "catalog-manifest.json"
            asset_manifest = root / "asset-manifest.json"
            validator_report = root / "validator.md"
            records = [
                {
                    "id": "Q1",
                    "name": "Example",
                    "slug": "example",
                    "description": "Description",
                    "year": 2000,
                    "firstRelease": "2000-01-01",
                    "genres": [],
                    "themes": [],
                    "developers": [],
                    "publishers": [],
                    "platforms": [],
                    "series": [],
                    "sources": [
                        {
                            "kind": "wikidata",
                            "id": "Q1",
                            "url": "https://www.wikidata.org/wiki/Q1",
                            "retrievedAt": "2026-10-17",
                        }
                    ],
                }
            ]
            catalog.write_text(json.dumps(records), encoding="utf-8")
            fixture.write_text(json.dumps(records), encoding="utf-8")
            catalog_manifest.write_text(
                json.dumps(
                    {
                        "selectorVersion": "v1",
                        "sourceDatasetSha256": "abc123",
                        "fixtureRecordIds": ["Q1"],
                        "decadeDistribution": {"2000": 1},
                    }
                ),
                encoding="utf-8",
            )
            asset_manifest.write_text(
                json.dumps(
                    {
                        "strategy": "procedural",
                        "status": "planned",
                        "recordCount": 1,
                        "assetCount": 1,
                        "assets": {
                            "example": {
                                "strategy": "procedural",
                                "status": "planned",
                                "sourceRecordId": "Q1",
                            }
                        },
                    }
                ),
                encoding="utf-8",
            )
            validator_report.write_text("Status: PASS\nUnique IDs: 1\nUnique slugs: 1\n", encoding="utf-8")

            report = build_phase0_report(
                catalog=catalog,
                fixture=fixture,
                catalog_manifest=catalog_manifest,
                asset_manifest=asset_manifest,
                validator_report=validator_report,
                commands=["python research/validate_dataset.py"],
            )

            for expected in (
                "1 fixture records",
                "abc123",
                "Validator status",
                "Unique IDs",
                "Unique slugs",
                "Provenance coverage",
                "procedural",
                "planned",
                "No UI",
                "No database",
                "No backend",
                "No GitHub repository",
                "No deployment",
            ):
                self.assertIn(expected, report)

    def test_report_derives_counts_from_artifacts(self):
        with project_scratch("phase0-report-scratch") as directory:
            root = Path(directory)
            record = {
                "id": "Q1",
                "name": "Example",
                "slug": "example",
                "description": "Description",
                "year": 2000,
                "firstRelease": "2000-01-01",
                "genres": [],
                "themes": [],
                "developers": [],
                "publishers": [],
                "platforms": [],
                "series": [],
                "sources": [{"kind": "wikidata", "id": "Q1", "retrievedAt": "2026-10-17"}],
            }
            paths = {}
            for name, value in (
                ("catalog", [record]),
                ("fixture", [record]),
                ("catalog_manifest", {"fixtureRecordIds": ["Q1"], "sourceDatasetSha256": "hash"}),
                (
                    "asset_manifest",
                    {"strategy": "procedural", "status": "planned", "assets": {"example": {}}},
                ),
            ):
                path = root / f"{name}.json"
                path.write_text(json.dumps(value), encoding="utf-8")
                paths[name] = path
            report = build_phase0_report(**paths)
            self.assertIn("1 records with valid provenance", report)
            self.assertIn("1 unique IDs", report)
            self.assertIn("1 unique slugs", report)

    def test_report_includes_independent_hash_and_command_evidence(self):
        with project_scratch("phase0-report-scratch") as directory:
            root = Path(directory)
            record = {
                "id": "Q1",
                "name": "Example",
                "slug": "example",
                "description": "Description",
                "year": 2000,
                "firstRelease": "2000-01-01",
                "genres": [],
                "themes": [],
                "developers": [],
                "publishers": [],
                "platforms": [],
                "series": [],
                "sources": [{"kind": "wikidata", "id": "Q1", "retrievedAt": "2026-10-17"}],
            }
            paths = {}
            for name, value in (
                ("catalog", [record]),
                ("fixture", [record]),
                ("catalog_manifest", {"fixtureRecordIds": ["Q1"], "sourceDatasetSha256": "hash"}),
                ("asset_manifest", {"strategy": "procedural", "status": "planned", "assets": {"example": {}}}),
            ):
                path = root / f"{name}.json"
                path.write_text(json.dumps(value), encoding="utf-8")
                paths[name] = path
            evidence = root / "verification.json"
            evidence.write_text(
                json.dumps(
                    {
                        "sourceHashBefore": "before-hash",
                        "sourceHashAfter": "after-hash",
                        "catalogUnchanged": True,
                        "allCommandsPassed": True,
                        "commands": [{"command": "python check", "returncode": 0}],
                    }
                ),
                encoding="utf-8",
            )

            report = build_phase0_report(**paths, verification_evidence=evidence)

            self.assertIn("Source hash before", report)
            self.assertIn("before-hash", report)
            self.assertIn("after-hash", report)
            self.assertIn("python check", report)


if __name__ == "__main__":
    unittest.main()

