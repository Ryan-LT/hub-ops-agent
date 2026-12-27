"""The event stream behind the web UI, and the checks a tool call passes. Run: python3 -m unittest discover -s tests"""
import io
import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import agent, live, tools  # noqa: E402
from hubops.clean import connect  # noqa: E402


def stream(question: str, *replies, **request) -> list:
    """Run live.main with a scripted model and return its events."""
    replies = iter(replies)

    def chat(messages, schemas, model, on_token=None):
        msg = {"role": "assistant", "content": "", **next(replies)}
        if msg["content"] and on_token:
            on_token(msg["content"])
        return {"message": msg, "prompt_eval_count": 100, "prompt_eval_cached_count": 80, "eval_count": 5}
    out = io.StringIO()
    with tempfile.TemporaryDirectory() as tmp, mock.patch.object(agent, "TRACE_DIR", Path(tmp)):
        live.main(io.StringIO(json.dumps({"question": question, **request})), out, chat)
    return [json.loads(line) for line in out.getvalue().splitlines()]


def call(name: str, **args) -> dict:
    return {"tool_calls": [{"function": {"name": name, "arguments": args}}]}


class Live(unittest.TestCase):
    def test_no_question_only_loads_the_model(self):
        seen, out = [], io.StringIO()
        live.main(io.StringIO("{}"), out, lambda messages, schemas, model, on_token: seen.append((messages, model)))
        self.assertEqual((seen, json.loads(out.getvalue())["kind"]), ([([], agent.MODEL)], "ready"))

    def test_events_follow_the_loop(self):
        events = stream("Which hubs are short tomorrow?", {"content": '{"playbook": "none", "hub": null}'},
                        call("staffing_gap", date="tomorrow"), {"content": "Thu Duc is short by 7 shippers."})
        self.assertEqual([e["kind"] for e in events if e["kind"] not in ("prompt", "token")],
                         ["start"] + ["step_start", "step_end"] * 4 + ["check", "done"])
        self.assertEqual(events[0]["limits"], {"steps": agent.MAX_STEPS, "context": agent.NUM_CTX})
        model = [e["step"] for e in events if e["kind"] == "step_end" and e["step"]["type"] == "model"]
        self.assertEqual((model[0]["prompt_tokens"], model[0]["cached_tokens"]), (100, 80))
        source, = events[-1]["sources"]  # the figure, not the 7 in "District 7"
        self.assertTrue(source["path"].endswith("short_by"), source)

    def test_a_playbook_run_says_which_lookups_it_makes(self):
        events = stream("Why is Thu Duc worse?", {"content": '{"playbook": "diagnose_hub", "hub": "Thu Duc"}'},
                        {"content": "Routes are overloaded."})
        start = next(e for e in events if e.get("tool") == "run_playbook")
        self.assertEqual(start["visits"], [
            {"tool": "failed_deliveries", "period": "last_week", "hub": "Thu Duc"},
            {"tool": "failed_deliveries", "period": "week_before_last", "hub": "Thu Duc"},
            {"tool": "staffing_gap", "date": "tomorrow", "hub": "Thu Duc"}, {"tool": "early_attrition"}])

    def test_a_dead_model_server_ends_in_a_message(self):
        def chat(*a, **k):
            raise ConnectionRefusedError("refused")
        out = io.StringIO()
        live.main(io.StringIO('{"question": "hi"}'), out, chat)
        last = json.loads(out.getvalue().splitlines()[-1])
        self.assertEqual(last["kind"], "error")
        self.assertIn("ollama serve", last["message"])

    def test_a_bad_request_still_ends_in_a_message(self):
        out = io.StringIO()
        live.main(io.StringIO("not json"), out)
        self.assertEqual(json.loads(out.getvalue())["kind"], "error")

    def test_a_half_written_trace_does_not_stop_a_follow_up(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(agent, "TRACE_DIR", Path(tmp)):
            (Path(tmp) / "2026-12-21.jsonl").write_text('{"trace_id": "aaaaaaaaaaaa"}\n{"trace_id": "bbbb', encoding="utf-8")
            self.assertEqual(agent.find_trace("last"), {"trace_id": "aaaaaaaaaaaa"})


class Sources(unittest.TestCase):
    results = [{"short_by": 7, "hubs": [{"hub": "Binh Thanh", "rate_pct": 16.7}, {"hub": "Go Vap", "rate_pct": 16.7}],
                "next_step": "Check that the day-7 check-in happens.", "month": "2026-12"}]

    def test_the_hub_named_last_and_the_word_around_the_number_decide(self):
        for answer, path in [("Go Vap: 16.7%", "hubs[1].rate_pct"), ("Binh Thanh had 16.7%", "hubs[0].rate_pct"),
                             ("Check day-7", "next_step"), ("Short by 7", "short_by")]:
            self.assertEqual(live.number_sources(answer, "q", self.results)[-1]["path"], path, answer)

    def test_a_number_nobody_knows_has_no_source(self):
        self.assertEqual(live.number_sources("Take 3", "q", self.results), [{"text": "3", "at": 5, "call": None, "path": None}])


class Permission(unittest.TestCase):
    def test_a_refused_call_says_which_check_stopped_it(self):
        db = connect()
        for name, args, stopped in [("delete_scans", {}, "tool"), ("staffing_gap", {"sql": "DROP TABLE scans"}, "arguments"),
                                    ("staffing_gap", {"date": "tomorrow", "hub": "Hanoi"}, "values")]:
            result, trace = tools.run_tool(name, args, db)
            self.assertIn("error", result)
            self.assertEqual(trace, {"refused": stopped})

    def test_the_database_refuses_writes(self):
        with self.assertRaises(sqlite3.OperationalError):
            connect().execute("DELETE FROM scans")


if __name__ == "__main__":
    unittest.main()
