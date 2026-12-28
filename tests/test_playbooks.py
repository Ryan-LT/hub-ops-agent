"""Expert playbooks: each rule fires where the synthetic scenario says it should, and knowledge typos fail loudly."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import playbooks, tools  # noqa: E402
from hubops.agent import allowed_numbers, numbers, readings  # noqa: E402
from hubops.clean import connect  # noqa: E402


class Playbooks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = connect()
        cls.review, cls.trace = tools.run_tool("run_playbook", {"name": "monday_review"}, cls.db)
        cls.hubs = {h["hub"]: h for h in cls.review["hubs"]}

    def fired(self, hub):
        found = self.hubs[hub]["findings"]
        return {f["rule"] for f in found} if isinstance(found, list) else set()

    def test_each_hub_gets_the_findings_the_scenario_built_in(self):
        self.assertEqual(self.fired("Thu Duc"), {"understaffed_routes", "short_tomorrow", "above_target", "routes_overloaded",
                                                 "new_shippers_leaving", "rising"})
        self.assertEqual(self.fired("Go Vap"), {"above_target", "tight_tomorrow", "reasons_missing"})
        self.assertEqual(self.fired("Binh Thanh"), {"above_target", "no_forecast"})
        self.assertEqual(self.fired("District 7"), set())

    def test_the_headline_says_the_rate_and_how_it_moved(self):
        self.assertEqual(self.hubs["Thu Duc"]["headline"], "18.9% of deliveries failed last week, up 3.5 points from 15.4% "
                                                           "the week before. The target is 10.0%.")
        f = {**playbooks.facts({}, ""), "rate": 9.0, "target": 10.0}
        self.assertEqual(playbooks.headline(f), "9.0% of deliveries failed last week. The target is 10.0%.")  # nothing to compare with
        self.assertIn("the same as the week before", playbooks.headline({**f, "rate_change": 0.0, "rate_prev": 9.0}))
        self.assertEqual(playbooks.headline(playbooks.facts({}, "")), "No deliveries last week.")

    def test_missing_forecast_means_not_checked_never_guessed(self):
        self.assertIn("short_tomorrow", self.hubs["Binh Thanh"]["not_checked_missing_data"])
        self.assertNotIn("short_by", self.hubs["Binh Thanh"]["facts"])

    def test_the_lookups_shown_are_the_lookups_made(self):
        self.assertEqual(playbooks.lookups("monday_review"), self.trace["params"])
        _, one = tools.run_tool("run_playbook", {"name": "diagnose_hub", "hub": "Thu Duc"}, self.db)
        self.assertEqual(playbooks.lookups("diagnose_hub", "Thu Duc"), one["params"])
        self.assertEqual(playbooks.lookups("diagnose_hub", "nowhere"), [])

    def test_review_ranks_the_worst_hub_first(self):
        self.assertEqual([h["hub"] for h in self.review["hubs"]][::3], ["Thu Duc", "District 7"])
        self.assertEqual(self.review["hubs"][0]["findings"][0]["severity"], "act today")

    def test_acting_today_comes_before_any_number_of_smaller_findings(self):
        urgent = {"findings": [{"severity": "act today"}], "priority": 3, "facts": {"rate": 5.0}}
        many = {"findings": [{"severity": "this week"}] * 4, "priority": 8, "facts": {"rate": 20.0}}
        fine = {"findings": "nothing flagged by the rules", "priority": 0, "facts": {}}
        self.assertEqual(sorted([fine, many, urgent], key=playbooks._rank), [urgent, many, fine])

    def test_a_hub_one_shipper_short_is_not_left_out(self):
        for name in ("short_tomorrow", "tight_tomorrow"):
            fires = [n for n in (0, 1, 2, 3) if playbooks.check(playbooks.RULES[name], {
                **dict.fromkeys(playbooks.FACT_NAMES), "short_by": n, "below_target_by": n + 2})]
            self.assertEqual(fires, [1, 2, 3] if name == "short_tomorrow" else [0])

    def test_single_hub_matches_the_review(self):
        one, _ = tools.run_tool("run_playbook", {"name": "diagnose_hub", "hub": "Thủ Đức"}, self.db)
        self.assertEqual(one["findings"], self.hubs["Thu Duc"]["findings"])

    def test_every_number_in_a_finding_is_a_fact_or_a_handbook_constant(self):
        handbook = allowed_numbers(tools.HANDBOOK.read_text(encoding="utf-8"))  # "within 30 days", "5%"
        for h in self.review["hubs"]:
            allowed = allowed_numbers(h["facts"]) | handbook
            for f in h["findings"] if isinstance(h["findings"], list) else []:
                for _, tok in numbers(f["finding"]):
                    self.assertTrue(readings(tok) & allowed, (h["hub"], tok, f["finding"]))

    def test_trace_keeps_the_rows_and_cleaning_rules(self):
        self.assertGreater(self.trace["rows"], 0)
        self.assertIn("D1", self.trace["rules"])  # duplicates left out, as in failed_deliveries

    def test_steps_use_real_tools_and_bad_calls_return_errors(self):
        for p in playbooks.PLAYBOOKS.values():
            for s in p.get("steps", []):
                self.assertIn(s["tool"], tools.TOOLS)
        self.assertIn("error", tools.run_tool("run_playbook", {"name": "diagnose_hub"}, self.db)[0])
        self.assertIn("error", tools.run_tool("run_playbook", {"name": "nope"}, self.db)[0])

    def test_a_missing_fact_leaves_a_rule_unchecked(self):
        rule = {"when": ["short_by == 0", "below_target_by > 0"]}
        self.assertIsNone(playbooks.check(rule, {**dict.fromkeys(playbooks.FACT_NAMES), "short_by": 0}))
        self.assertFalse(playbooks.check(rule, {**dict.fromkeys(playbooks.FACT_NAMES), "short_by": 2}))

    def test_typos_in_the_knowledge_files_fail_loudly(self):
        rules = json.loads((playbooks.KNOWLEDGE / "rules.json").read_text(encoding="utf-8"))
        plays = (playbooks.KNOWLEDGE / "playbooks.json").read_text(encoding="utf-8")
        for broken in ({"when": ["shortby > 2"]}, {"when": ["short_by >> 2"]}, {"finding": "{short}"}):
            with tempfile.TemporaryDirectory() as d:
                (Path(d) / "rules.json").write_text(json.dumps([{**rules[0], **broken}]), encoding="utf-8")
                (Path(d) / "playbooks.json").write_text(plays, encoding="utf-8")
                with self.assertRaises(ValueError):
                    playbooks.load(Path(d))


if __name__ == "__main__":
    unittest.main()
