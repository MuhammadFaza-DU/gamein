import hashlib
import json
from pathlib import Path
import unittest

from research.tests.test_support import PROJECT_ROOT, project_scratch
from research.verify_phase0 import verify_phase0


class Phase0VerificationTests(unittest.TestCase):
    def test_verification_records_equal_catalog_hashes_and_command_evidence(self):
        catalog = PROJECT_ROOT / "data" / "games.json"
        fixture = PROJECT_ROOT / "data" / "fixtures" / "catalog-21.json"
        catalog_manifest = PROJECT_ROOT / "data" / "manifests" / "catalog-21.json"
        asset_manifest = PROJECT_ROOT / "data" / "manifests" / "assets-catalog-21.json"
        with project_scratch("phase0-verification-test") as directory:
            evidence_path = Path(directory) / "verification.json"
            result = verify_phase0(
                catalog=catalog,
                fixture=fixture,
                catalog_manifest=catalog_manifest,
                asset_manifest=asset_manifest,
                evidence_output=evidence_path,
                scratch_root=directory,
            )

            evidence = json.loads(evidence_path.read_text(encoding="utf-8"))
            self.assertEqual(result["sourceHashBefore"], result["sourceHashAfter"])
            self.assertTrue(result["catalogUnchanged"])
            self.assertEqual(evidence["sourceHashBefore"], hashlib.sha256(catalog.read_bytes()).hexdigest())
            self.assertGreaterEqual(len(evidence["commands"]), 4)
            self.assertTrue(all(command["returncode"] == 0 for command in evidence["commands"]))
            for command in evidence["commands"]:
                self.assertIn(str(directory), command["command"])


if __name__ == "__main__":
    unittest.main()
