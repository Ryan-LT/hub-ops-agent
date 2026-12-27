"""The raw data view must show what is in the files, and flag exactly the rows cleaning flagged."""
import csv
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import raw  # noqa: E402
from hubops.clean import RAW, build  # noqa: E402


class Raw(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.log = {rule: (source, rows) for rule, source, rows, *_ in build()}

    def test_every_rule_flags_as_many_rows_as_the_cleaning_log(self):
        for rule, (source, rows) in self.log.items():
            with self.subTest(rule=rule):
                self.assertEqual(raw.page(source, rule)["total"], rows)

    def test_rows_are_the_file_word_for_word(self):
        with open(RAW / "roster_sheet.csv", encoding="utf-8", newline="") as f:
            lines = list(csv.reader(f))
        second = raw.page("roster_sheet", "all", 1)
        self.assertEqual(second["columns"], lines[0])
        self.assertEqual([r["cells"] for r in second["rows"]], lines[1 + raw.PAGE:1 + 2 * raw.PAGE])

    def test_a_missing_forecast_is_shown_as_a_gap(self):
        gap = raw.page("forecast", "M2")["rows"]
        self.assertEqual([(r["cells"], r["fixes"][0]["to"]) for r in gap], [(["2026-12-22", "HUB-BT", ""], None)])

    def test_a_file_the_database_does_not_hold_is_not_shown_as_if_it_did(self):
        with tempfile.TemporaryDirectory() as tmp:
            for f in RAW.glob("*.csv"):
                (Path(tmp) / f.name).write_bytes(f.read_bytes())  # newer than the database, as after a build that failed
            with mock.patch.object(raw, "RAW", Path(tmp)), self.assertRaisesRegex(ValueError, "last good data"):
                raw.page("forecast")

    def test_a_copy_points_at_the_scan_that_counts(self):
        copy = raw.page("scans", "D1")["rows"][0]
        self.assertTrue(copy["left_out"])
        self.assertRegex(next(f["to"] for f in copy["fixes"] if f["rule"] == "D1"), r"^SC\d{7}$")


if __name__ == "__main__":
    unittest.main()
