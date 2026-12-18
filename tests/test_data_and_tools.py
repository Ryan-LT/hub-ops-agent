"""The cleaning must recover the truth the generator wrote in data/answer_key.json.

The answer key is computed in data/generate.py with plain Python, from the true
events before they were damaged; the cleaning must find exactly the damage the
generator injected, no more and no less.
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "data"))

import generate  # noqa: E402
from hubops import clean  # noqa: E402

KEY = json.loads((ROOT / "data" / "answer_key.json").read_text(encoding="utf-8"))
NAME = clean.HUB_NAMES


class Cleaning(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        path = Path(cls.tmp.name) / "hubops.db"
        cls.log = {row[0]: row[2] for row in clean.build(path)}
        cls.db = clean.connect(path)

    @classmethod
    def tearDownClass(cls):
        cls.db.close()
        cls.tmp.cleanup()

    # ---- cleaning ---------------------------------------------------------
    def test_every_injected_duplicate_is_flagged_and_nothing_else(self):
        kept = self.db.execute("SELECT COUNT(*) FROM scans WHERE duplicate_of IS NULL").fetchone()[0]
        self.assertEqual(self.log["D1"], KEY["scans"]["duplicates_injected"])
        self.assertEqual(kept, KEY["scans"]["true_rows"])

    def test_day_first_dates_are_not_read_as_month_first(self):
        first, last = self.db.execute("SELECT MIN(scan_date), MAX(scan_date) FROM scans").fetchone()
        self.assertEqual((first, last), ("2026-11-23", "2026-12-20"))

    def test_every_reason_variant_maps_to_its_code(self):
        for code, texts in generate.REASON_TEXT.items():
            for text in texts:
                self.assertEqual(clean.reason_code(text), code, text)

    def test_roster_noise_is_caught(self):
        noise = KEY["roster_noise"]
        self.assertEqual(self.log["C1"], noise["left_company"])
        self.assertEqual(self.log["C2"], noise["unknown_id"])
        self.assertEqual(self.log["U1"], noise["duplicate_rows"])
        self.assertEqual(self.log["M1"], noise["blank_shift"])

    def test_every_hub_spelling_is_recognised(self):
        for hub, (_, spellings) in generate.HUBS.items():
            for s in spellings:
                self.assertEqual(clean.hub_id(s), hub, s)
        self.assertIsNone(clean.hub_id("Hanoi"))


if __name__ == "__main__":
    unittest.main()
