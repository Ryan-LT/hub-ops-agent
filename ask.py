"""Ask the hub ops agent a question and see how the answer was made.

  python3 ask.py "Which hubs are short of shippers tomorrow?"
  python3 ask.py --sql "What was our failed-delivery rate last week?"
  python3 ask.py --trace last        # replay the full trace of the last question
  python3 ask.py --rules             # the data-cleaning rules
  python3 ask.py --feedback last wrong "Thu Duc needs 23, not 26"   # mark an answer for review
  python3 ask.py                     # interactive
"""
import argparse
import json
import logging
import sys
import textwrap

from hubops.agent import FEEDBACK_FILE, MODEL, ask, find_trace, record_feedback, why_stopped
from hubops.clean import ROOT, RULES


def setup_logging(verbose: bool) -> None:
    (ROOT / "logs").mkdir(exist_ok=True)
    handlers = [logging.FileHandler(ROOT / "logs" / "hubops.log", encoding="utf-8")]
    if verbose:
        handlers.append(logging.StreamHandler(sys.stderr))
    logging.basicConfig(level=logging.INFO, handlers=handlers, format="%(asctime)s %(levelname)s %(message)s")


def show(res: dict, sql: bool) -> None:
    print(f"\n{res['answer']}\n")
    if res.get("blocked"):
        print(f"  (blocked draft, kept in trace {res['trace_id']}: {res['draft'][:200]!r})\n")
    print("How this answer was made")
    if not res["tool_calls"]:
        print("  no tool was called")
    for i, c in enumerate(res["tool_calls"], 1):
        args = ", ".join(f"{k}={v!r}" for k, v in c["args"].items())
        print(f"  {i}. {c['tool']}({args})")
        t = c["trace"]
        if "error" in c["result"]:
            print(f"     error returned to the model: {c['result']['error']}")
        if t.get("rows") is not None:
            print(f"     rows used: {t['rows']:,}")
        if t.get("rules"):
            print("     cleaning rules behind these rows: " + ", ".join(t["rules"]) + "  (python3 ask.py --rules)")
        if t.get("source"):
            print(f"     source: {t['source']}")
        if sql and t.get("sql"):
            print(f"     params: {json.dumps(t['params'])}")
            for q in t["sql"]:
                print(textwrap.indent(q, "       | "))
    nc = res["number_check"]
    verdict = "all found in tool results" if nc["ok"] else "NOT found in tool results: " + ", ".join(nc["ungrounded"])
    print(f"  number check: {nc['checked']} number(s) checked, {verdict}"
          + (" (after one rewrite)" if res["rewritten"] else ""))
    print(f"  {res['model']} · {res['model_calls']} model call(s) · {res['tokens']['prompt']:,} prompt + "
          f"{res['tokens']['output']:,} output tokens · {res['seconds']} s · trace {res['trace_id']}\n")


def show_trace(t: dict) -> None:
    print(f"trace {t['trace_id']}  {t['time']}  model {t['model']}  prompt {t['prompt_version']}  "
          f"data date {t['data_today']}")
    print(f"Q: {t['question']}\n")
    for i, s in enumerate(t["steps"], 1):
        if s["type"] == "tool":
            print(f"{i}. tool {s['tool']}({json.dumps(s['args'], ensure_ascii=False)})  {s['seconds']} s")
            print(textwrap.indent(json.dumps(s["result"], ensure_ascii=False, indent=1), "     "))
        else:
            what = ("calls " + ", ".join(f"{c['name']}({json.dumps(c.get('arguments'), ensure_ascii=False)})"
                                         for c in s["tool_calls"])) if s["tool_calls"] else {"find": "picks a playbook", "section": "picks a handbook section"}.get(s["type"], "answers")
            print(f"{i}. {s['type']} {what}  {s['seconds']} s, {s['prompt_tokens']} prompt / "
                  f"{s['output_tokens']} output tokens")
            if s["content"]:
                print(textwrap.indent(s["content"], "     "))
    print(f"\nnumber check: {t['number_check']}  rewritten: {t['rewritten']}  total {t['seconds']} s")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("question", nargs="*")
    p.add_argument("--model", default=MODEL)
    p.add_argument("--sql", action="store_true", help="also print the SQL behind each tool call")
    p.add_argument("--trace", metavar="ID", help="print a saved trace step by step ('last' for the latest)")
    p.add_argument("--rules", action="store_true", help="print the data-cleaning rules and exit")
    p.add_argument("-v", "--verbose", action="store_true", help="also print the log to stderr")
    p.add_argument("--feedback", nargs="+", metavar="ARG",
                   help="mark an answer: --feedback TRACE_ID|last right|wrong [note]")
    a = p.parse_args()
    setup_logging(a.verbose)
    if a.rules:
        for rule, (src, desc) in RULES.items():
            print(f"{rule:3} {src:13} {desc}")
        return
    if a.feedback:
        if len(a.feedback) < 2:
            p.error("--feedback needs a trace id ('last') and right|wrong")
        try:
            e = record_feedback(a.feedback[0], a.feedback[1], " ".join(a.feedback[2:]))
        except ValueError as problem:
            p.error(str(problem))
        print(f"saved: {e['verdict']} for trace {e['trace_id']} ({e['question']!r}) in {FEEDBACK_FILE}")
        return
    if a.trace:
        t = find_trace(a.trace)
        show_trace(t) if t else print(f"no trace {a.trace!r} in traces/")
        return
    try:
        if a.question:
            show(ask(" ".join(a.question), model=a.model), a.sql)
        else:
            chat(a)
    except (EOFError, KeyboardInterrupt):  # Ctrl-D, Ctrl-C
        print()
    except Exception as e:  # the full error is in logs/hubops.log
        logging.getLogger("hubops").exception("stopped")
        raise SystemExit(why_stopped(e, a.model))


def chat(a: argparse.Namespace) -> None:
    print(f"Hub Ops Assistant ({a.model}). Ask a question, or press Enter to quit. Follow-ups are understood.")
    history = []
    while True:
        q = input("\n> ").strip()
        if not q:
            break
        res = ask(q, model=a.model, history=history[-3:])  # the last 3 turns are enough context
        show(res, a.sql)
        history.append(res)


if __name__ == "__main__":
    main()
