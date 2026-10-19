"""Tests for the shared JSON helpers used by the research pipeline."""

import json
from pathlib import Path
import shutil
import tempfile
import unittest

from research.jsonio import read_json, write_json_atomic


class ReadJsonTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_reads_plain_utf8(self):
        path = self.tmp / "plain.json"
        path.write_text('{"a": 1}', encoding="utf-8")
        self.assertEqual(read_json(path), {"a": 1})

    def test_reads_utf8_with_bom(self):
        # PowerShell 5.1 and Notepad write UTF-8 with a BOM by default; a plain
        # "utf-8" read then fails and a caller that swallows the error loses the
        # whole cache.  The BOM must be tolerated.
        path = self.tmp / "bom.json"
        path.write_text('\ufeff{"a": 1}', encoding="utf-8")
        self.assertEqual(read_json(path), {"a": 1})

    def test_returns_default_for_missing_file(self):
        self.assertIsNone(read_json(self.tmp / "missing.json"))
        self.assertEqual(read_json(self.tmp / "missing.json", default={}), {})

    def test_corrupt_json_raises_instead_of_being_swallowed(self):
        path = self.tmp / "broken.json"
        path.write_text("{not json", encoding="utf-8")
        with self.assertRaises(json.JSONDecodeError):
            read_json(path)


class WriteJsonAtomicTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def test_writes_json_and_fully_replaces_previous_content(self):
        path = self.tmp / "out.json"
        write_json_atomic(path, {"long": "x" * 200})
        write_json_atomic(path, {"short": 1})
        self.assertEqual(read_json(path), {"short": 1})
        self.assertEqual(sorted(item.name for item in self.tmp.iterdir()), ["out.json"])

    def test_serialization_failure_leaves_no_temporary_file_and_no_target(self):
        path = self.tmp / "out.json"

        class NotSerializable:
            pass

        with self.assertRaises(TypeError):
            write_json_atomic(path, {"bad": NotSerializable()})
        self.assertFalse(path.exists())
        self.assertEqual(sorted(item.name for item in self.tmp.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
