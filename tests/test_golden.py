"""The golden dataset shown to people must be the real one, scored against today's data and the prompt in use."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from eval.run_eval import score  # noqa: E402
from hubops import clean  # noqa: E402
from hubops.agent import prompt_version  # noqa: E402
from hubops.golden import EVAL, RESULTS, golden  # noqa: E402


class Golden(unittest.TestCase):
    def setUp(self):
        self.db = clean.connect()
        self.addCleanup(self.db.close)

    def test_the_saved_answers_are_for_these_questions_and_still_get_the_same_score(self):
        for name, file in RESULTS.items():
            asked = [json.loads(x) for x in (EVAL / f"{name}.jsonl").read_text(encoding="utf-8").splitlines() if x]
            saved = [json.loads(x) for x in (EVAL / "results" / f"{file}.jsonl").read_text(encoding="utf-8").splitlines()]
            self.assertEqual([s["item"] for s in saved], asked)
            for s in saved:
                with self.subTest(id=s["item"]["id"]):
                    self.assertEqual(score(s["item"], s["result"], self.db), s["score"])
                    self.assertEqual(s["result"]["prompt_version"], prompt_version(), "run eval/run_eval.py again")

    def test_every_question_has_a_right_answer(self):
        rows = golden(self.db)
        self.assertEqual(len(rows), 47)
        for r in rows:
            with self.subTest(id=r["id"]):
                self.assertEqual(bool(r["right"]), r["kind"] != "refuse")
        need = {r["id"]: r["right"] for r in rows}
        self.assertEqual(need["ST2"], [{"field": "short_by", "of": None, "values": [7]}])
        self.assertEqual([x["of"] for x in need["H1"]], ["Thu Duc", "Go Vap", "Binh Thanh", "District 7"])
        self.assertEqual(need["ST3"][1]["values"], [22, 25])


if __name__ == "__main__":
    unittest.main()
