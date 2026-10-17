import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unittest

from research.enrich_steam_appid import enrich_catalog
from research.fix_dataset import fix_dataset
from research.tests.test_support import project_scratch, subprocess_environment


class LegacyCliSafetyTests(unittest.TestCase):
    def test_default_legacy_invocations_refuse_to_choose_dataset_as_output(self):
        root = Path(__file__).resolve().parents[2]
        dataset = root / "data" / "games.json"
        before = hashlib.sha256(dataset.read_bytes()).hexdigest()

        commands = [
            [sys.executable, str(root / "research" / "fix_dataset.py")],
            [sys.executable, str(root / "research" / "enrich_steam_appid.py")],
        ]
        for command in commands:
            with self.subTest(command=command[-1]):
                result = subprocess.run(
                    command,
                    cwd=root,
                    capture_output=True,
                    text=True,
                    env=subprocess_environment(root / ".cache" / "phase0-tests"),
                    check=False,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("explicit output", result.stderr.lower())

        after = hashlib.sha256(dataset.read_bytes()).hexdigest()
        self.assertEqual(before, after)

    def test_failed_fix_stage_preserves_in_place_input_bytes(self):
        with project_scratch("legacy-fix-failure") as directory:
            path = directory / "catalog.json"
            path.write_bytes(b"{not-json")
            before = path.read_bytes()

            with self.assertRaises(ValueError):
                fix_dataset(path, path)

            self.assertEqual(path.read_bytes(), before)

    def test_failed_enrichment_preserves_in_place_input_bytes(self):
        records = [{"id": "Q1", "slug": "one", "name": "One"}]
        with project_scratch("legacy-enrich-failure") as directory:
            path = directory / "catalog.json"
            path.write_text(json.dumps(records, indent=1) + "\n", encoding="utf-8")
            before = path.read_bytes()

            with self.assertRaises(RuntimeError):
                enrich_catalog(path, path, query_runner=lambda _: None)

            self.assertEqual(path.read_bytes(), before)

    def test_explicit_output_path_keeps_legacy_stage_non_destructive(self):
        records = [{"id": "Q1", "slug": "one", "genres": [], "themes": []}]
        with project_scratch("legacy-explicit-output") as root:
            input_path = root / "input.json"
            output_path = root / "output.json"
            input_path.write_text(json.dumps(records, indent=1) + "\n", encoding="utf-8")
            before = input_path.read_bytes()

            fix_dataset(input_path, output_path)

            self.assertEqual(input_path.read_bytes(), before)
            self.assertTrue(output_path.exists())


if __name__ == "__main__":
    unittest.main()
