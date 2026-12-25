"""The cleaning and the tools must recover the truth the generator wrote in data/answer_key.json.

The answer key is computed in data/generate.py with plain Python, from the true
events before they were damaged; the tools compute the same numbers with SQL
from the damaged exports. Two independent paths, one answer.
"""
import datetime as dt
import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "data"))

import generate  # noqa: E402
from hubops import clean, tools  # noqa: E402

KEY = json.loads((ROOT / "data" / "answer_key.json").read_text(encoding="utf-8"))
NAME = clean.HUB_NAMES


class DataAndTools(unittest.TestCase):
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

    def run_tool(self, name, **args):
        result, _ = tools.run_tool(name, args, self.db)
        self.assertNotIn("error", result)
        return result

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
            for s in spellings + [f"{NAME[hub]} ({hub})"]:
                self.assertEqual(clean.hub_id(s), hub, s)
        for not_one_hub in ("Hanoi", "HUB-Q7, HUB-TD", "HUB-Q7 and Thu Duc", "HUB-BTA", "HUB-TDM", "Thu Duc 2", "District 70"):
            self.assertIsNone(clean.hub_id(not_one_hub), not_one_hub)

    def test_words_that_only_look_alike_without_accents_are_not_guessed(self):
        for text, code in [("Khách không mua nữa", "unclassified"), ("KH không tiện nhận", "unclassified"),
                           ("Trời mưa", "weather"), ("Khách hết tiền", "cod_not_ready")]:
            self.assertEqual(clean.reason_code(text), code, text)

    def test_a_time_with_a_zone_is_stored_as_vietnam_time(self):
        for text in ("2026-12-14T09:30:00+07:00", "2026-12-14T02:30:00+00:00", "2026-12-14T09:30:00"):
            self.assertEqual(clean.parse_scan_time(text)[0].isoformat(), "2026-12-14T09:30:00")

    def test_the_overloaded_routes_the_rules_infer_are_in_the_data(self):
        load = dict(self.db.execute("""SELECT hub_id, 1.0 * COUNT(*) / COUNT(DISTINCT scan_date || shipper_id) FROM scans
            WHERE duplicate_of IS NULL AND scan_date BETWEEN '2026-12-14' AND '2026-12-20' GROUP BY hub_id""").fetchall())
        self.assertEqual([hub for hub, parcels in load.items() if parcels > tools.PARCELS_PER_SHIPPER], ["HUB-TD"])

    # ---- tools vs the answer key -------------------------------------------
    def test_failed_deliveries_last_week(self):
        r, k = self.run_tool("failed_deliveries", period="last_week"), KEY["failed_deliveries"]["last_week"]
        self.assertEqual((r["attempts"], r["failed"], r["failed_rate_pct"]), (k["attempts"], k["failed"], k["rate_pct"]))
        prev = KEY["failed_deliveries"]["week_before"]
        for h in r["by_hub"]:
            hub = next(i for i, n in NAME.items() if n == h["hub"])
            self.assertEqual(h["failed_rate_pct"], k["by_hub"][hub]["rate_pct"])
            self.assertEqual(h["previous_failed_rate_pct"], prev["by_hub"][hub]["rate_pct"])
        true_top = [clean.REASON_LABELS[c] for c in k["reasons"] if c not in ("not_recorded", "unclassified")][:3]
        self.assertEqual([t["reason"] for t in r["top_reasons"][:3]], true_top)
        self.assertEqual(r["previous_period"]["failed_rate_pct"], prev["rate_pct"])
        self.assertEqual(r["change_pct_points"], round(k["rate_pct"] - prev["rate_pct"], 1))

    def test_failed_deliveries_has_no_data_for_this_week(self):
        r = self.run_tool("failed_deliveries", period="this_week")
        self.assertNotIn("failed_rate_pct", r)
        self.assertIn("No delivery scans", r["note"])

    def test_staffing_tomorrow(self):
        r = self.run_tool("staffing_gap", date="tomorrow")
        truth = KEY["staffing"]["2026-12-22"]
        for h in r["hubs"]:
            k = truth[next(i for i, n in NAME.items() if n == h["hub"])]
            self.assertEqual(h["confirmed_shippers"], k["confirmed_fte"], h["hub"])
            self.assertEqual(h["unconfirmed_on_roster"], k["unconfirmed"], h["hub"])
            if k["forecast"] is None:
                self.assertTrue(h["status"].startswith("unknown"))
                self.assertNotIn("required_shippers", h)  # never imputed
            else:
                self.assertEqual((h["required_shippers"], h["target_with_buffer"], h["status"].split(":")[0]),
                                 (k["required"], k["target"], k["status"]))
        self.assertEqual(r["short_hubs"], ["Thu Duc"])
        self.assertEqual(r["no_forecast_hubs"], ["Binh Thanh"])

    def test_the_gap_to_the_target_is_said_in_words(self):
        go_vap, = self.run_tool("staffing_gap", date="tomorrow", hub="Go Vap")["hubs"]
        self.assertEqual(go_vap["status"], "tight: 24.5 confirmed is enough for the 24 required, but 3 below the target of 27")

    def test_a_period_the_scans_only_partly_cover_is_not_compared(self):
        def period(start, end):
            return self.run_tool("failed_deliveries", period="custom", start_date=start, end_date=end)
        partly = period("2026-11-27", "2026-12-03")  # the 7 days before start on 20 Nov, the scans on 23 Nov
        self.assertNotIn("change_pct_points", partly)
        self.assertNotIn("change_pct_points", partly["by_hub"][0])
        self.assertIn("Not compared", partly["data_notes"][-1])
        self.assertIn("change_pct_points", period("2026-11-30", "2026-12-06"))

    def test_a_roster_with_every_shift_blank_counts_nobody(self):
        db = sqlite3.connect(":memory:")
        db.row_factory = sqlite3.Row
        self.db.backup(db)
        db.execute("UPDATE roster SET fte = NULL WHERE hub_id = 'HUB-Q7'")
        hub, = tools.run_tool("staffing_gap", {"date": "tomorrow", "hub": "Q7"}, db)[0]["hubs"]
        self.assertEqual((hub["confirmed_shippers"], hub["short_by"]), (0.0, hub["required_shippers"]))

    def test_out_of_time_is_reported_even_outside_the_top_five(self):
        db = sqlite3.connect(":memory:")
        db.row_factory = sqlite3.Row
        self.db.backup(db)
        db.execute("""UPDATE scans SET reason_code = 'weather' WHERE reason_code = 'out_of_time' AND rowid NOT IN
                      (SELECT rowid FROM scans WHERE reason_code = 'out_of_time' ORDER BY scan_date DESC LIMIT 3)""")
        reasons = [r["reason"] for r in tools.run_tool("failed_deliveries", {}, db)[0]["top_reasons"]]
        self.assertEqual((len(reasons), reasons[-1]), (6, "shipper ran out of time"))

    def test_early_attrition_cohorts(self):
        r, k = self.run_tool("early_attrition"), KEY["attrition"]
        got = {c["month"]: {"hired": c["hired"], "left_within_30d": c["left_within_30d"]} for c in r["cohorts"]}
        self.assertEqual(got, k["cohorts"])
        incomplete = [c for c in r["cohorts"] if not c["complete"]]
        self.assertEqual([c["month"] for c in incomplete], ["2026-11"])
        self.assertNotIn("rate_pct", incomplete[0])  # cannot be compared by mistake
        self.assertEqual(r["trend"], "rising")
        by_hub = {h["hub"]: (h["hired"], h["left_within_30d"]) for h in r["by_hub_recent"]["hubs"]}
        self.assertEqual(by_hub, {NAME[i]: (v["hired"], v["left_within_30d"])
                                  for i, v in k["by_hub_since_2026_09"].items()})

    def test_attrition_at_one_hub_warns_that_the_numbers_are_small(self):
        notes = " ".join(tools.run_tool("early_attrition", {"hub": "Binh Thanh"}, self.db)[0]["data_notes"])
        self.assertIn("Small numbers: Binh Thanh hires", notes)
        self.assertNotIn("Small numbers", str(tools.run_tool("early_attrition", {}, self.db)[0]))

    def test_attrition_with_too_few_months_says_so(self):
        for day in ("2026-06-20", "2026-07-10", "2026-08-05"):
            with mock.patch.object(tools, "TODAY", dt.date.fromisoformat(day)):
                r = tools.run_tool("early_attrition", {}, self.db)[0]
            self.assertTrue("No trend yet" in r.get("note", "") or len([c for c in r["cohorts"] if c["complete"]]) > 1, (day, r))

    def test_handbook_matches_the_constants_in_code(self):
        text = tools.handbook_sections()
        self.assertIn(f"{tools.PARCELS_PER_SHIPPER} delivery attempts a day", text["staffing"])
        self.assertIn(f"{int(tools.BUFFER * 100)}% buffer", text["staffing"])
        for section in ("staffing", "onboarding"):  # qwen3:8b told a new shipper 40, having read only the staffing section
            self.assertIn("at most 25 parcels a day", text[section])
        self.assertIn(f"at or below {int(tools.FAILED_TARGET_PCT)}%", text["failed_deliveries"])
        self.assertEqual((generate.PARCELS_PER_SHIPPER, generate.BUFFER), (tools.PARCELS_PER_SHIPPER, tools.BUFFER))

    # ---- bad arguments come back as errors the model can read ---------------
    def test_bad_arguments_return_errors(self):
        for name, args in [("staffing_gap", {"hub": "Hanoi"}), ("failed_deliveries", {"period": "last_year"}),
                           ("staffing_gap", {"date": "next week"}), ("read_handbook", {"section": "salary"}),
                           ("failed_deliveries", {"city": "HCMC"}), ("drop_table", {}), ("staffing_gap", {"hub": ["Q7"]}),
                           ("staffing_gap", {"date": 5}), ("read_handbook", {"section": ["staffing"]}),
                           ("failed_deliveries", {"period": "custom", "start_date": "2026-12-20", "end_date": "2026-12-14"})]:
            result, _ = tools.run_tool(name, args, self.db)
            self.assertIn("error", result, (name, args))


if __name__ == "__main__":
    unittest.main()
