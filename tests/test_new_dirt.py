"""Dirt the rules have never seen: it must be flagged, said in the answer, or stop the build. Never guessed, never hidden."""
import csv
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import clean, tools  # noqa: E402


class NewDirt(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.raw = Path(tmp.name)
        self.path = self.raw / "test.db"
        for f in clean.RAW.glob("*.csv"):  # the last two days of scans, which is quick and enough for most of these tests
            lines = f.read_bytes().splitlines(keepends=True)
            (self.raw / f.name).write_bytes(b"".join(lines[:1] + lines[1:][-6000:]))

    def all_four_weeks(self):
        (self.raw / "scans.csv").write_bytes((clean.RAW / "scans.csv").read_bytes())

    def change(self, name, edit):
        """Edit one export (row 0 is its header) and clean everything again: rows hit per rule."""
        with open(self.raw / name, encoding="utf-8", newline="") as f:
            rows = list(csv.reader(f))
        rows = edit(rows) or rows
        with open(self.raw / name, "w", encoding="utf-8", newline="") as f:
            csv.writer(f).writerows(rows)
        return {row[0]: row[2] for row in clean.build(self.path, self.raw)}

    def query(self, sql):
        db = clean.connect(self.path)
        self.addCleanup(db.close)
        return [tuple(r) for r in db.execute(sql)]

    def notes(self, tool, **args):
        db = clean.connect(self.path)
        self.addCleanup(db.close)
        return " ".join(tools.run_tool(tool, args, db)[0]["data_notes"])

    def test_an_unknown_status_is_flagged_and_not_counted(self):
        week = "SELECT COUNT(*) FROM scans WHERE duplicate_of IS NULL AND scan_date BETWEEN '2026-12-14' AND '2026-12-20'"
        clean.build(self.path, self.raw)
        before = self.query(week)[0][0]

        def edit(rows):
            for row, status in zip(rows[-3:], ["RETURNED", "RETURNED", "Delivery failed"]):
                row[5] = status
        self.assertEqual(self.change("scans.csv", edit)["S2"], 3)
        db = clean.connect(self.path)
        self.addCleanup(db.close)
        self.assertEqual(tools.run_tool("failed_deliveries", {}, db)[0]["attempts"], before - 3)
        self.assertIn("3 scans have a status that is neither", self.notes("failed_deliveries"))
        self.assertIn(("S2", "RETURNED", 2), self.query("SELECT rule, value, rows FROM unrecognised"))

    def test_unknown_roster_words_are_listed_with_their_count(self):
        def edit(rows):
            rows[2][1], rows[3][3], rows[4][3] = "Tan Binh", "ca tối", "ca tối"
        self.change("roster_sheet.csv", edit)
        found = self.query("SELECT rule, field, value, rows FROM unrecognised WHERE source = 'roster_sheet'")
        self.assertIn(("H1", "hub", "Tan Binh", 1), found)
        self.assertIn(("M1", "shift", "ca tối", 2), found)

    def test_an_unreadable_export_keeps_the_last_good_database(self):
        clean.build(self.path, self.raw)
        scans = self.query("SELECT COUNT(*) FROM scans")
        first = (self.raw / "scans.csv").read_text(encoding="utf-8").splitlines()[1].split(",")[0]
        for name, row, column, value in [("scans.csv", 2, 4, "Nov 23 2026 8:01"), ("scans.csv", 2, 3, "HUB-TB"),
                                         ("scans.csv", 0, 5, "result"), ("forecast.csv", 2, 2, "about 900"),
                                         ("scans.csv", 2, slice(3, None), []), ("scans.csv", 2, 0, first),
                                         ("shippers_hr.csv", 2, 3, "03/04/2026"), ("shippers_hr.csv", 2, 2, "HUB-TB"),
                                         ("forecast.csv", 2, 0, "22/12/2026"), ("forecast.csv", 2, 1, "HUB-TB"),
                                         ("forecast.csv", 2, 2, "1.085"), ("forecast.csv", 2, 1, "HUB-Q7")]:
            good = (self.raw / name).read_bytes()
            with self.subTest(value=value), self.assertRaises(clean.UNREADABLE):
                self.change(name, lambda rows: rows[row].__setitem__(column, value))
            (self.raw / name).write_bytes(good)
            self.assertEqual(self.query("SELECT COUNT(*) FROM scans"), scans)
        self.assertEqual([f.name for f in self.raw.glob("test.db*")], ["test.db"])

    def test_an_edited_export_is_cleaned_again_before_the_next_answer(self):
        count = "SELECT COUNT(*) FROM scans"
        with mock.patch.multiple(clean, DB_PATH=self.path, RAW=self.raw):
            rows = self.query(count)[0][0]
            scans = self.raw / "scans.csv"
            whole = scans.read_bytes()
            newer = self.path.stat().st_mtime + 5
            scans.write_text("\n".join(scans.read_text(encoding="utf-8").splitlines()[:-1]) + "\n", encoding="utf-8")
            os.utime(scans, (newer, newer))
            self.assertEqual(self.query(count)[0][0], rows - 1)
            older = self.raw / "older.csv"  # an export written before the last build, put in place after it
            older.write_bytes(whole)
            os.utime(older, (1, 1))
            os.utime(self.path)
            older.replace(scans)
            self.assertEqual(self.query(count)[0][0], rows)
            scans.write_text("broken", encoding="utf-8")
            os.utime(scans, (newer * 2, newer * 2))
            with self.assertLogs("hubops", "ERROR"):  # and the last good database still answers
                self.assertEqual(self.query(count)[0][0], rows)

    def test_a_blank_forecast_is_a_missing_one(self):
        def edit(rows):
            next(r for r in rows if r[:2] == ["2026-12-22", "HUB-TD"])[2] = ""
        self.assertEqual(self.change("forecast.csv", edit)["M2"], 2)
        self.assertIn("Thu Duc: no parcel forecast", self.notes("staffing_gap", date="tomorrow"))

    def test_a_bad_copy_of_a_roster_row_does_not_hide_the_good_one(self):
        counted = "SELECT COUNT(*), SUM(fte) FROM roster WHERE roster_date = '2026-12-22' AND excluded_by IS NULL AND fte > 0"
        clean.build(self.path, self.raw)
        before = self.query(counted)

        def edit(rows):
            i, good = next((i, r) for i, r in enumerate(rows) if r[0] == "22/12/2026" and r[3].lower() == "full")
            date, hub, *rest = good
            rows[i:i] = [[date, "Tan Binh", *rest], [date, hub, rest[0], "", *rest[2:]]]
        hits = self.change("roster_sheet.csv", edit)
        self.assertEqual(self.query(counted), before)
        self.assertEqual(hits["U1"], 3)  # the row with no shift is the copy, wherever it stands

    def test_a_morning_row_and_an_afternoon_row_make_one_day(self):
        counted = "SELECT SUM(fte) FROM roster WHERE roster_date = '2026-12-22' AND excluded_by IS NULL"
        clean.build(self.path, self.raw)
        before = self.query(counted)
        for first, second, copies in [("sáng", "chiều", 2), ("AM", "full", 2), ("full", "PM", 3)]:  # 2 copies are in the data
            def edit(rows):
                i = next(i for i, r in enumerate(rows) if r[0] == "22/12/2026" and clean.halves(r[3]) == clean.AM | clean.PM)
                rows[i:i + 1] = [[*rows[i][:3], first, ""], [*rows[i][:3], second, ""]]
            good = (self.raw / "roster_sheet.csv").read_bytes()
            with self.subTest(first=first, second=second):
                self.assertEqual(self.change("roster_sheet.csv", edit)["U1"], copies)
                self.assertEqual(self.query(counted), before)
            (self.raw / "roster_sheet.csv").write_bytes(good)

    def test_a_hub_that_sent_no_roster_is_not_called_short(self):
        self.change("roster_sheet.csv", lambda rows: [r for r in rows if r[0] != "22/12/2026" or clean.hub_id(r[1]) != "HUB-TD"])
        db = clean.connect(self.path)
        self.addCleanup(db.close)
        result = tools.run_tool("staffing_gap", {"date": "tomorrow"}, db)[0]
        self.assertEqual((result["short_hubs"], result["no_forecast_hubs"]), ([], ["Binh Thanh"]))
        self.assertIn("Thu Duc: no roster rows for 2026-12-22", " ".join(result["data_notes"]))
        thu_duc = tools.run_tool("run_playbook", {"name": "diagnose_hub", "hub": "Thu Duc"}, db)[0]
        self.assertIn("short_tomorrow", thu_duc["not_checked_missing_data"])

    def test_a_forecast_ten_times_too_big_is_used_but_said(self):
        self.all_four_weeks()  # "usual" needs them

        def edit(rows):
            next(r for r in rows if r[:2] == ["2026-12-22", "HUB-TD"])[2] = "8850"
        self.assertEqual(self.change("forecast.csv", edit)["N2"], 1)
        self.assertIn("Thu Duc: the forecast of 8850 parcels is far from the usual", self.notes("staffing_gap", date="tomorrow"))
        self.assertNotIn("N2", self.notes("staffing_gap", date="tomorrow", hub="Go Vap"))

    def test_a_missing_upload_and_a_jump_in_one_problem_raise_an_alert(self):
        self.all_four_weeks()

        def edit(rows):
            last_day = [r for r in rows[1:] if r[4].startswith(("2026-12-20", "20/12/2026"))]
            for r in [r for r in last_day if r[5].lower().startswith("fail")][:60]:
                r[6] = "xe hỏng"
            lost = {r[0] for r in [r for r in last_day if r[3] == "HUB-TD"][100:]}
            return [r for r in rows if r[0] not in lost]
        self.change("scans.csv", edit)
        self.assertEqual({(kind, subject) for kind, subject in self.query("SELECT kind, subject FROM alerts")},
                         {("scans", "HUB-TD"), ("share", "R3")})
        self.assertIn("Thu Duc: 9", self.notes("failed_deliveries", period="yesterday"))

    def test_an_ordinary_day_raises_nothing(self):
        clean.build(self.path, self.raw)
        self.assertEqual(self.query("SELECT * FROM alerts") + self.query("SELECT * FROM forecast WHERE flagged_by IS NOT NULL"), [])


if __name__ == "__main__":
    unittest.main()
