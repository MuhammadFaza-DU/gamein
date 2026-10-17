import json
import subprocess
import sys
import unittest
from pathlib import Path

from research.clean_wikidata import clean_catalog
from research.enrich_steam_appid import enrich_catalog
from research.fix_dataset import fix_dataset
from research.run_pipeline import run_pipeline
from research.data_contract import validate_catalog
from research.tests.test_support import project_scratch, subprocess_environment


def write_json(path: Path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def pipeline_input():
    return [
        {
            "id": "Q100",
            "name": "Alpha Game",
            "description": "An example game.",
            "genres": ["Puzzle"],
            "themes": [],
            "developers": ["Studio"],
            "publishers": ["Publisher"],
            "platforms": ["PC"],
            "series": [],
            "firstRelease": "1990-01-02",
            "year": 1990,
        },
        {
            "id": "Q101",
            "name": "Beta Game",
            "description": "Another example game.",
            "genres": ["Action"],
            "themes": [],
            "developers": [],
            "publishers": [],
            "platforms": ["PC"],
            "series": [],
            "firstRelease": "2001-03-04",
            "year": 2001,
        },
    ]


class PipelineTests(unittest.TestCase):
    def test_clean_stage_preserves_existing_theme_values_and_classifies_raw_genres(self):
        raw = pipeline_input()[0]
        raw["genres"] = ["science fiction"]
        raw.pop("themes")
        with project_scratch("pipeline-theme") as root:
            input_path = root / "raw.json"
            output_path = root / "clean.json"
            write_json(input_path, [raw])

            clean_catalog(input_path, output_path, resolver=lambda _: {})
            records = json.loads(output_path.read_text(encoding="utf-8"))

        self.assertEqual(records[0]["themes"], ["Sci-Fi"])

    def test_existing_stages_accept_explicit_input_and_output_paths(self):
        with project_scratch("pipeline-stages") as root:
            raw = root / "raw.json"
            cleaned = root / "cleaned.json"
            fixed = root / "fixed.json"
            enriched = root / "enriched.json"
            write_json(raw, pipeline_input())

            clean_catalog(raw, cleaned)
            fix_dataset(cleaned, fixed)
            enrich_catalog(fixed, enriched, steam_lookup={"Q100": 777})

            self.assertTrue(cleaned.exists())
            self.assertTrue(fixed.exists())
            records = json.loads(enriched.read_text(encoding="utf-8"))
            self.assertEqual(records[0]["steamAppId"], 777)
            self.assertEqual(records[0]["slug"], "alpha-game")

    def test_pipeline_adds_valid_wikidata_provenance_to_every_record(self):
        with project_scratch("pipeline-provenance") as root:
            input_path = root / "input.json"
            output_path = root / "output.json"
            write_json(input_path, pipeline_input())

            report = run_pipeline(
                count=2,
                output_path=output_path,
                work_dir=root / "work",
                enrich_steam=False,
                input_path=input_path,
                retrieved_at="2026-10-17",
            )

            records = json.loads(output_path.read_text(encoding="utf-8"))
            self.assertEqual(report.record_count, 2)
            self.assertEqual(validate_catalog(records, require_sources=True).errors, [])
            for record in records:
                self.assertEqual(record["sources"][0]["kind"], "wikidata")
                self.assertEqual(record["sources"][0]["id"], record["id"])
                self.assertEqual(record["sources"][0]["retrievedAt"], "2026-10-17")
                self.assertEqual(record["sources"][0]["retrievalMode"], "offline-snapshot")
                self.assertIn("not live re-fetched", record["sources"][0]["note"])

    def test_failed_pipeline_preserves_existing_output_bytes(self):
        with project_scratch("pipeline-failure") as root:
            input_path = root / "invalid-input.json"
            output_path = root / "output.json"
            output_path.write_bytes(b"previous output\n")
            write_json(input_path, [{"id": "Q999", "slug": "bad"}])

            with self.assertRaises(ValueError):
                run_pipeline(
                    count=1,
                    output_path=output_path,
                    work_dir=root / "work",
                    enrich_steam=False,
                    input_path=input_path,
                    retrieved_at="2026-10-17",
                )

            self.assertEqual(output_path.read_bytes(), b"previous output\n")

    def test_cli_works_from_a_different_working_directory(self):
        with project_scratch("pipeline-cli") as root:
            input_path = root / "input.json"
            output_path = root / "output.json"
            work_dir = root / "work"
            other_cwd = root / "other-cwd"
            other_cwd.mkdir()
            write_json(input_path, pipeline_input())
            script = Path(__file__).resolve().parents[1] / "run_pipeline.py"

            result = subprocess.run(
                [
                    sys.executable,
                    str(script),
                    "--count",
                    "2",
                    "--input",
                    str(input_path),
                    "--output",
                    str(output_path),
                    "--work-dir",
                    str(work_dir),
                    "--skip-steam",
                ],
                cwd=other_cwd,
                capture_output=True,
                text=True,
                env=subprocess_environment(root),
                check=False,
            )

            self.assertEqual(result.returncode, 0, result.stderr + result.stdout)
            self.assertTrue(output_path.exists())
            self.assertEqual(
                validate_catalog(
                    json.loads(output_path.read_text(encoding="utf-8")), require_sources=True
                ).errors,
                [],
            )

    def test_shorter_valid_candidate_preserves_existing_output_by_default(self):
        with project_scratch("pipeline-shrink-default") as root:
            input_path = root / "input.json"
            output_path = root / "existing.json"
            write_json(input_path, [pipeline_input()[0]])
            write_json(output_path, pipeline_input())
            before = output_path.read_bytes()

            with self.assertRaisesRegex(ValueError, "fewer records"):
                run_pipeline(
                    count=1,
                    output_path=output_path,
                    work_dir=root / "work",
                    enrich_steam=False,
                    input_path=input_path,
                    retrieved_at="2026-10-17",
                )

            self.assertEqual(output_path.read_bytes(), before)

    def test_allow_shrink_explicitly_replaces_scratch_catalog(self):
        with project_scratch("pipeline-shrink-opt-in") as root:
            input_path = root / "input.json"
            output_path = root / "existing.json"
            write_json(input_path, [pipeline_input()[0]])
            write_json(output_path, pipeline_input())

            report = run_pipeline(
                count=1,
                output_path=output_path,
                work_dir=root / "work",
                enrich_steam=False,
                input_path=input_path,
                retrieved_at="2026-10-17",
                allow_shrink=True,
            )

            self.assertEqual(report.record_count, 1)
            self.assertEqual(len(json.loads(output_path.read_text(encoding="utf-8"))), 1)

    def test_same_or_larger_candidate_writes_without_shrink_override(self):
        with project_scratch("pipeline-no-shrink") as root:
            input_path = root / "input.json"
            output_path = root / "existing.json"
            write_json(input_path, pipeline_input())
            write_json(output_path, [pipeline_input()[0]])

            report = run_pipeline(
                count=2,
                output_path=output_path,
                work_dir=root / "work",
                enrich_steam=False,
                input_path=input_path,
                retrieved_at="2026-10-17",
            )

            self.assertEqual(report.record_count, 2)

    def test_input_output_and_stage_aliases_are_rejected_before_writes(self):
        with project_scratch("pipeline-alias") as root:
            input_path = root / "input.json"
            output_path = root / "output.json"
            work_dir = root / "work"
            write_json(input_path, pipeline_input())
            write_json(output_path, pipeline_input())

            before_input = input_path.read_bytes()
            with self.assertRaisesRegex(ValueError, "alias|inside work"):
                run_pipeline(
                    count=2,
                    output_path=input_path,
                    work_dir=work_dir,
                    enrich_steam=False,
                    input_path=input_path,
                )
            self.assertEqual(input_path.read_bytes(), before_input)

            work_dir.mkdir()
            stage_output = work_dir / "raw.json"
            with self.assertRaisesRegex(ValueError, "alias|inside work"):
                run_pipeline(
                    count=2,
                    output_path=stage_output,
                    work_dir=work_dir,
                    enrich_steam=False,
                    input_path=input_path,
                )
            self.assertFalse(stage_output.exists())

            stage_input = work_dir / "clean.json"
            write_json(stage_input, pipeline_input())
            stage_input_before = stage_input.read_bytes()
            with self.assertRaisesRegex(ValueError, "alias|inside work"):
                run_pipeline(
                    count=2,
                    output_path=output_path,
                    work_dir=work_dir,
                    enrich_steam=False,
                    input_path=stage_input,
                )
            self.assertEqual(stage_input.read_bytes(), stage_input_before)


if __name__ == "__main__":
    unittest.main()
