"""The trail shown to people must add up to the agent's own number, from lines that are really in the files."""
import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import clean  # noqa: E402
from hubops.trail import trail  # noqa: E402


class Trail(unittest.TestCase):
    def test_the_lines_add_up_to_the_answer(self):
        db = clean.connect()
        self.addCleanup(db.close)
        t = trail(db)
        working = sum(r["days"] or 0 for r in t["rows"])
        needed = math.ceil(int(t["forecast"]["text"].split(",")[2]) / t["per_shipper"])
        self.assertEqual(working, t["hub"]["confirmed_shippers"])
        self.assertEqual(math.ceil(needed - working), t["hub"]["short_by"])
        self.assertEqual(t["hub"]["short_by"], 7)
        self.assertTrue(all(r["text"].startswith("22/12/2026,") for r in t["rows"]))
        self.assertEqual({r["rule"] for r in t["rows"] if not r["days"]}, {"U1", "C2", "M1"})


if __name__ == "__main__":
    unittest.main()
