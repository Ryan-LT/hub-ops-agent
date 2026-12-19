"""Ask the hub ops agent a question and see how the answer was made.

  python3 ask.py "Which hubs are short of shippers tomorrow?"
  python3 ask.py --sql "What was our failed-delivery rate last week?"
  python3 ask.py --rules             # the data-cleaning rules
  python3 ask.py                     # interactive
"""
import argparse
import json
import textwrap

from hubops.agent import MODEL, ask
from hubops.clean import RULES


def show(res: dict, sql: bool) -> None:
    print(f"\n{res['answer']}\n")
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
    print(f"  number check: {nc['checked']} number(s) in the answer, {verdict}"
          + (" (after one rewrite)" if res["rewritten"] else ""))
    print(f"  {res['model']} · {res['model_calls']} model call(s) · {res['tokens']['prompt']:,} prompt + "
          f"{res['tokens']['output']:,} output tokens · {res['seconds']} s\n")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("question", nargs="*")
    p.add_argument("--model", default=MODEL)
    p.add_argument("--sql", action="store_true", help="also print the SQL behind each tool call")
    p.add_argument("--rules", action="store_true", help="print the data-cleaning rules and exit")
    a = p.parse_args()
    if a.rules:
        for rule, (src, desc) in RULES.items():
            print(f"{rule:3} {src:13} {desc}")
        return
    if a.question:
        show(ask(" ".join(a.question), model=a.model), a.sql)
        return
    print(f"Hub Ops Assistant ({a.model}). Ask a question, or press Enter to quit.")
    while True:
        q = input("\n> ").strip()
        if not q:
            break
        show(ask(q, model=a.model), a.sql)


if __name__ == "__main__":
    main()
