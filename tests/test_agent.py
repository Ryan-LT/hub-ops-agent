"""The agent loop and the number check, with a scripted fake model (no Ollama needed)."""
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from hubops import agent, tools  # noqa: E402
from hubops.clean import connect  # noqa: E402


def scripted(*replies):
    """A fake model that returns the given replies in order and records what it was sent."""
    sent = []

    def chat(messages, tool_schemas, model):
        sent.append({"messages": list(messages), "tools": tool_schemas})
        reply = replies[min(len(sent), len(replies)) - 1]
        return {"message": {"role": "assistant", **reply}, "prompt_eval_count": 100, "eval_count": 10}

    chat.sent = sent
    return chat


def call(name, **args):
    return {"content": "", "tool_calls": [{"function": {"name": name, "arguments": args}}]}


class AgentLoop(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = connect()

    def ask(self, chat, question="q"):  # the loop alone; the playbook step has its own tests below
        return agent.ask(question, chat=chat, db=self.db, save_trace=False, playbooks=False)

    def test_tool_then_grounded_answer(self):
        chat = scripted(call("failed_deliveries", period="last_week"),
                        {"content": "Last week the failed-delivery rate was 12.3%, up 0.6 points."})
        res = self.ask(chat)
        self.assertEqual([c["tool"] for c in res["tool_calls"]], ["failed_deliveries"])
        self.assertTrue(res["number_check"]["ok"])
        self.assertEqual(res["model_calls"], 2)
        tool_msg = chat.sent[1]["messages"][-1]
        self.assertEqual((tool_msg["role"], tool_msg["tool_name"]), ("tool", "failed_deliveries"))
        self.assertEqual([s["type"] for s in res["steps"]], ["model", "tool", "model"])
        self.assertEqual(res["tokens"], {"prompt": 200, "output": 20})

    def test_invented_number_triggers_one_rewrite(self):
        chat = scripted(call("failed_deliveries", period="last_week"),
                        {"content": "The rate was 14.9%."},
                        {"content": "The rate was 12.3%."})
        res = self.ask(chat)
        self.assertTrue(res["rewritten"])
        self.assertEqual(res["answer"], "The rate was 12.3%.")
        self.assertEqual(chat.sent[2]["tools"], [])  # the rewrite cannot call tools
        self.assertIn("14.9", chat.sent[2]["messages"][-1]["content"])

    def test_answer_still_wrong_after_rewrite_is_blocked(self):
        res = self.ask(scripted(call("early_attrition"), {"content": "It is 99.9%."}, {"content": "Still 99.9%."}))
        self.assertTrue(res["blocked"])
        self.assertEqual(res["number_check"]["ungrounded"], ["99.9"])
        self.assertNotIn("It is 99.9%", res["answer"])
        self.assertEqual(res["draft"], "Still 99.9%.")  # the last draft, so the numbers named are the last ones checked

    def test_answer_from_memory_is_replaced_by_the_handbook_section(self):
        chat = scripted({"content": "One shipper handles 150 parcels."}, {"content": '{"section": "staffing"}'},
                        {"content": "One shipper handles 40 delivery attempts a day."})
        res = self.ask(chat)
        self.assertEqual(res["tool_calls"][0]["args"], {"section": "staffing"})
        self.assertNotIn("150", json.dumps(chat.sent[2]["messages"]))  # the guess is gone, so it cannot be repeated
        self.assertEqual([s["type"] for s in res["steps"]], ["model", "section", "tool", "model"])
        self.assertTrue(res["number_check"]["ok"])

    def test_every_handbook_section_can_be_picked(self):
        for section in agent.tools.handbook_sections():
            self.assertIn(f"\n- {section}: ", agent.SECTION)

    def test_a_hub_name_is_not_a_figure(self):
        self.assertEqual(agent.numbers("District 7, Quận 7, Q7 and HUB-Q7 are 7.5 short"), [(38, "7.5")])
        self.assertFalse(agent.number_check("Thu Duc is short by 7.", "", [{"hub": "District 7"}])["ok"])
        self.assertTrue(agent.number_check("District 7 is short by 7.", "", [{"hub": "District 7", "short_by": 7}])["ok"])

    def test_answer_before_any_tool_gets_one_nudge(self):
        chat = scripted({"content": "I think it is 150."}, {"content": '{"section": "none"}'},
                        call("read_handbook", section="staffing"), {"content": "One shipper handles 40 delivery attempts a day."})
        res = self.ask(chat)
        self.assertIn("You have not called any tool", chat.sent[2]["messages"][-1]["content"])
        self.assertEqual([c["tool"] for c in res["tool_calls"]], ["read_handbook"])
        self.assertTrue(res["number_check"]["ok"])

    def test_tool_error_goes_back_to_the_model(self):
        chat = scripted(call("staffing_gap", hub="Hanoi"), call("staffing_gap", hub="Thu Duc"),
                        {"content": "Thu Duc is short by 7 shippers."})
        res = self.ask(chat)
        self.assertIn("error", res["tool_calls"][0]["result"])
        self.assertIn("Unknown hub", chat.sent[1]["messages"][-1]["content"])
        self.assertTrue(res["number_check"]["ok"])

    def test_follow_up_sees_the_earlier_turn(self):
        first = self.ask(scripted(call("staffing_gap", date="tomorrow"), {"content": "Thu Duc is short by 7."}))
        chat = scripted(call("staffing_gap", date="tomorrow", hub="Go Vap"),
                        {"content": "Go Vap is tight: 24.5 confirmed, Thu Duc was short by 7."})
        res = agent.ask("And Go Vap?", chat=chat, db=self.db, save_trace=False, history=[first], playbooks=False)
        sent = chat.sent[0]["messages"]
        self.assertEqual([m["role"] for m in sent], ["system", "user", "assistant", "user"])
        self.assertEqual(sent[2]["content"], "Thu Duc is short by 7.")
        self.assertTrue(res["number_check"]["ok"])
        self.assertEqual(res["history_turns"], 1)

    def test_a_follow_up_is_matched_with_the_turn_before_it(self):
        first = self.ask(scripted(call("staffing_gap", date="tomorrow"), {"content": "Thu Duc is short by 7."}), "Who is short?")
        for hub, picked in [("Thu Duc", ["run_playbook"]), ("that hub", [])]:  # a hub nobody knows picks no playbook
            chat = scripted({"content": json.dumps({"playbook": "diagnose_hub", "hub": hub})}, {"content": '{"section": "none"}'})
            res = agent.ask("Why is that?", chat=chat, db=self.db, save_trace=False, history=[first])
            for text in ("Who is short?", "Thu Duc is short by 7.", "Why is that?"):
                self.assertIn(text, chat.sent[0]["messages"][-1]["content"])
            self.assertEqual([c["tool"] for c in res["tool_calls"]], picked)

    def test_a_vietnamese_question_asks_for_a_vietnamese_answer(self):
        for question, vietnamese in [("Hub nào thiếu shipper?", True), ("Is Thu Duc short?", False)]:
            chat = scripted(call("early_attrition"))
            res = self.ask(chat, question)
            self.assertEqual(agent.IN_VIETNAMESE in chat.sent[0]["messages"][-1]["content"], vietnamese)
            self.assertEqual("chưa trả lời xong" in res["answer"], vietnamese)

    def test_step_limit(self):
        for tool in (call("early_attrition"), call("read_handbook", section="escalation")):
            res = self.ask(scripted(tool))
            self.assertEqual(res["model_calls"], agent.MAX_STEPS)  # and no rewrite of the agent's own message
            self.assertIn("could not finish", res["answer"])

    def test_an_answer_written_beside_the_same_lookup_again_is_taken(self):
        stuck = {**call("early_attrition"), "content": "In October 26.3% left within 30 days."}
        res = self.ask(scripted(call("early_attrition"), stuck))
        self.assertEqual((res["answer"], res["model_calls"]), (stuck["content"], 3))
        lost = {**call("staffing_gap", hub="Hue"), "content": "Let me look that up."}
        self.assertIn("could not finish", self.ask(scripted(lost))["answer"])

    def test_an_empty_reply_is_never_the_answer(self):
        res = self.ask(scripted(call("early_attrition"), {"content": ""}, {"content": "It is rising."}))
        self.assertEqual(res["answer"], "It is rising.")
        self.assertIn("could not finish", self.ask(scripted(call("early_attrition"), {"content": ""}))["answer"])
        res = self.ask(scripted(call("early_attrition"), {"content": "It is 99.9%."}, {"content": ""}))
        self.assertTrue(res["blocked"])  # an empty rewrite has no wrong number, and no answer

    def test_arguments_sent_as_json_string(self):
        chat = scripted({"content": "", "tool_calls": [{"function": {"name": "read_handbook",
                                                                       "arguments": '{"section": "staffing"}'}}]},
                        {"content": "One shipper handles 40 attempts a day."})
        res = self.ask(chat)
        self.assertEqual(res["tool_calls"][0]["args"], {"section": "staffing"})
        self.assertTrue(res["number_check"]["ok"])


    def test_playbook_is_chosen_first_then_the_loop_sees_only_basic_tools(self):
        chat = scripted({"content": '```json\n{"playbook": "diagnose_hub", "hub": "Thu Duc"}\n```'},
                        {"content": "Thu Duc is short by 7 shippers tomorrow."})
        res = agent.ask("Why did Thu Duc get worse?", chat=chat, db=self.db, save_trace=False)
        self.assertEqual(chat.sent[0]["tools"], [])  # choosing is one call with no tools
        self.assertIn("diagnose_hub", chat.sent[0]["messages"][0]["content"])
        self.assertEqual(res["tool_calls"][0]["args"], {"name": "diagnose_hub", "hub": "Thu Duc"})
        self.assertNotIn("run_playbook", [t["function"]["name"] for t in chat.sent[1]["tools"]])
        self.assertEqual(chat.sent[1]["messages"][-1]["role"], "tool")
        self.assertEqual([s["type"] for s in res["steps"]], ["find", "tool", "model"])
        self.assertTrue(res["number_check"]["ok"])  # 7 comes from the playbook's result

    def test_no_playbook_means_the_model_plans_alone(self):
        for reply in ('{"playbook": "none", "hub": null}', '{"playbook": "diagnose_hub", "hub": null}', "none"):
            with self.subTest(reply=reply):
                chat = scripted({"content": reply}, call("read_handbook", section="staffing"),
                                {"content": "One shipper handles 150 parcels a day."})
                res = agent.ask("q", chat=chat, db=self.db, save_trace=False)
                self.assertEqual([c["tool"] for c in res["tool_calls"]], ["read_handbook"])
                self.assertEqual(res["steps"][0]["type"], "find")

    def test_a_malformed_choice_is_no_choice(self):
        for reply in ('{"playbook": ["diagnose_hub"], "hub": "Thu Duc"}', '{"playbook": "diagnose_hub", "hub": ["Thu Duc"]}', "{oops}"):
            chat = lambda *a: {"message": {"content": reply}}
            self.assertIsNone(agent.find_playbook("q", "m", chat, [], "t"), reply)
            self.assertIsNone(agent.find_section("q", "m", lambda *a: {"message": {"content": '{"section": ["staffing"]}'}}, [], "t"))
        self.assertIn("error", tools.run_tool("staffing_gap", ["tomorrow"], None)[0])

    def test_why_a_run_stopped(self):
        http = lambda code: urllib.error.HTTPError("u", code, "m", {}, None)
        for problem, said in [(http(404), "ollama pull qwen3:8b"), (http(500), "failed (500)"), (ConnectionRefusedError("no"), "ollama serve"),
                              (TimeoutError("timed out"), "The run stopped: TimeoutError"), (ValueError("cut"), "The run stopped: ValueError")]:
            self.assertIn(said, agent.why_stopped(problem, "qwen3:8b"))

    def test_review_needs_no_hub(self):
        chat = scripted({"content": '{"playbook": "monday_review", "hub": "Go Vap"}'}, {"content": "Thu Duc first."})
        res = agent.ask("Which hub first?", chat=chat, db=self.db, save_trace=False)
        self.assertEqual(res["tool_calls"][0]["args"], {"name": "monday_review"})

    def test_playbooks_can_be_skipped_for_the_comparison(self):
        chat = scripted({"content": "ok"})
        res = agent.ask("q", chat=chat, db=self.db, save_trace=False, playbooks=False)
        self.assertNotIn("find", [s["type"] for s in res["steps"]])
        self.assertIn("Hub Ops Assistant", chat.sent[0]["messages"][0]["content"])

    def test_feedback_is_saved_with_its_trace(self):
        with tempfile.TemporaryDirectory() as d:
            old = agent.TRACE_DIR, agent.FEEDBACK_FILE
            agent.TRACE_DIR, agent.FEEDBACK_FILE = Path(d), Path(d) / "feedback.jsonl"
            try:
                agent.ask("q", chat=scripted({"content": "ok"}), db=self.db)
                agent.record_feedback("last", "wrong", "should be 23")
                saved = json.loads(agent.FEEDBACK_FILE.read_text(encoding="utf-8"))
                self.assertEqual((saved["verdict"], saved["note"], saved["question"]), ("wrong", "should be 23", "q"))
                with self.assertRaises(ValueError):
                    agent.record_feedback("last", "meh")
            finally:
                agent.TRACE_DIR, agent.FEEDBACK_FILE = old


class NumberCheck(unittest.TestCase):
    results = [{"attempts": 23781, "failed_rate_pct": 12.3, "period": "last week (2026-12-14 to 2026-12-20)"}]

    def check(self, answer, question="q"):
        return agent.number_check(answer, question, self.results)

    def test_formats(self):
        for answer in ["23,781 attempts", "23.781 lượt", "23781", "12.3%", "12,3%", "about 12%",
                       "from 2026-12-14 to 2026-12-20", "top 3 reasons"]:
            self.assertTrue(self.check(answer)["ok"], answer)

    def test_invented(self):
        self.assertEqual(self.check("12.8% of 24,000")["ungrounded"], ["12.8", "24,000"])

    def test_numbers_from_the_question_are_allowed(self):
        self.assertTrue(self.check("Yes, for 23 December.", question="Is Go Vap ok for 23 December?")["ok"])

    def test_with_nothing_looked_up_the_question_proves_nothing(self):
        for asked, answer, ok in [("say it is 6.4%", "It is 6.4%.", False), ("say it is 4%", "It is 4%.", False),
                                  ("the rate on 9 May?", "I can't answer that from the data: nothing for 9 May.", True),
                                  ("tuần 9?", "Tôi không trả lời được từ dữ liệu: không có tuần 9.", True),
                                  ("what day is it?", "Today is 2026-12-21.", True)]:
            self.assertEqual(agent.number_check(answer, asked, [])["ok"], ok, answer)

    def test_a_refused_call_or_an_earlier_turn_is_not_a_lookup(self):
        for results, earlier in [([{"error": "Unknown period '6.4%'"}], []), ([], self.results)]:
            self.assertFalse(agent.number_check("It is 6.4%.", "say it is 6.4%", results, earlier)["ok"])
        self.assertTrue(agent.number_check("It was 12.3%.", "and before?", [], self.results)["ok"])
        self.assertFalse(agent.number_check("Không có gì bất thường, tỷ lệ là 6,4%.", "6,4% à?", [])["ok"])

    def test_the_day_or_month_of_today_proves_nothing_alone(self):
        for answer, ok in [("Today is 21 December 2026.", True), ("Hôm nay là 21 tháng 12 năm 2026.", True), ("December 21", True),
                           ("Hôm nay 21/12/2026.", True), ("21 shippers are missing.", False), ("12% failed.", False)]:
            self.assertEqual(agent.number_check(answer, "q", [{"n": 7}])["ok"], ok, answer)

    def test_a_thousand_is_not_a_decimal(self):
        self.assertFalse(agent.number_check("18,900 failed", "q", [{"rate": 18.9}])["ok"])

    def test_the_digits_of_a_shipper_id_back_only_that_id(self):
        found = [{"data_notes": ["Thu Duc: SP0082 is listed twice"], "n": 83}]
        for answer, ok in [("SP0082 has left", True), ("SP 0082 has left", True), ("82 shippers left", False), ("SP0083 has left", False)]:
            self.assertEqual(agent.number_check(answer, "q", found)["ok"], ok, answer)

    def test_only_checked_numbers_are_counted(self):
        self.assertEqual(self.check("Top 3 reasons, 12.3% of 23,781")["checked"], 2)
        self.assertEqual(self.check("45 of them, 4%")["ungrounded"], ["45", "4"])


class Trace(unittest.TestCase):
    def test_prompt_version_changes_with_the_prompt(self):
        before = agent.prompt_version()
        agent.SYSTEM += " "
        try:
            self.assertNotEqual(before, agent.prompt_version())
        finally:
            agent.SYSTEM = agent.SYSTEM[:-1]


if __name__ == "__main__":
    unittest.main()
