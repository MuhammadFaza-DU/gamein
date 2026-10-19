"""Contract tests for honest provenance entries."""

import unittest

from research.provenance import (
    RETRIEVAL_LIVE,
    RETRIEVAL_SNAPSHOT,
    attach_sources,
    wikipedia_source,
    wikidata_source,
)


class ProvenanceTests(unittest.TestCase):
    def test_wikidata_source_has_required_contract_fields(self):
        source = wikidata_source("Q42", "2026-10-19", live=True)
        self.assertEqual(source["kind"], "wikidata")
        self.assertEqual(source["id"], "Q42")
        self.assertEqual(source["url"], "https://www.wikidata.org/wiki/Q42")
        self.assertEqual(source["retrievedAt"], "2026-10-19")
        self.assertEqual(source["retrievalMode"], RETRIEVAL_LIVE)
        self.assertEqual(source["license"], "CC0")

    def test_snapshot_mode_is_never_labelled_live(self):
        source = wikidata_source("Q42", "2026-10-19", live=False)
        self.assertEqual(source["retrievalMode"], RETRIEVAL_SNAPSHOT)
        self.assertIn("not live", source["note"])

    def test_wikipedia_source_records_license_and_language(self):
        source = wikipedia_source(
            "Pong", "en", "https://en.wikipedia.org/wiki/Pong", "2026-10-19", live=True
        )
        self.assertEqual(source["kind"], "wikipedia")
        self.assertEqual(source["license"], "CC BY-SA 4.0")
        self.assertEqual(source["lang"], "en")
        self.assertEqual(source["id"], "Pong")
        self.assertEqual(source["url"], "https://en.wikipedia.org/wiki/Pong")

    def test_attach_sources_replaces_existing_list_without_mutating_input(self):
        record = {"id": "Q42", "sources": [{"kind": "stale"}]}
        result = attach_sources(record, [wikidata_source("Q42", "2026-10-19", live=True)])
        self.assertEqual(result["sources"][0]["kind"], "wikidata")
        self.assertEqual(record["sources"][0]["kind"], "stale")

    def test_attach_sources_does_not_share_the_sources_list(self):
        sources = [wikidata_source("Q42", "2026-10-19", live=True)]
        result = attach_sources({"id": "Q42"}, sources)
        result["sources"].append({"kind": "mutated"})
        self.assertEqual(len(sources), 1)


if __name__ == "__main__":
    unittest.main()
