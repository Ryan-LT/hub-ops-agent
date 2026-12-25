"""Run the golden set against a model and score it.

  python3 eval/run_eval.py                       # default model
  python3 eval/run_eval.py --model qwen3.8:27b
  python3 eval/run_eval.py --only FD1,ST4
  python3 eval/run_eval.py --only DX1,DX2 --runs 10 --temperature 0.6                 # consistency
  python3 eval/run_eval.py --only DX1,DX2 --runs 10 --temperature 0.6 --no-playbooks  # without playbooks

Each golden item names the tool and arguments a correct agent should use, and
which values of that tool's result must appear in the answer. Expected values
are read from the tool itself (the tools are checked against the answer key by
the unit tests), so this measures the model layer: did it pick the right tool,
pass the right arguments, report the numbers faithfully, and refuse when the
data cannot answer.

Items with "expect_from" instead of "tool" score only the answer, so runs
with and without playbooks are comparable. With --runs N each question is
asked N times; accuracy is the share of all answers that pass, and
consistency is DANA's measure: 2 x |share of runs passed - 0.5|, averaged
over questions (100% = same verdict every run, right or wrong).

Writes eval/results/<model>.md (the table) and eval/results/<model>.jsonl
(every answer with its full trace).
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

from hubops import agent, tools  # noqa: E402
from hubops.agent import MODEL, ask, numbers, prompt_version, readings  # noqa: E402
from hubops.clean import connect, fold  # noqa: E402

REFUSAL = ["can't answer that from the data", "cannot", "not specified", "not included", "not cover", "can't", "can not", "unable", "not available", "no data", "don't have", "do not have",
           "not have", "no forecast", "not estimated", "not possible", "not yet", "have not", "haven't",
           "not reached", "no information", "not in the data", "isn't available", "is not available",
           "khong the", "khong tra loi duoc", "khong co", "chua co", "chua du"]


def canonical(tool: str, args: dict):
    """Arguments reduced to what they mean, so 'tomorrow' == '2026-12-22' and 'Thu Duc' == 'HUB-TD'."""
    args = {k: v for k, v in (args or {}).items() if v not in (None, "")}
    try:
        hub = tools.resolve_hub(args.get("hub"))
        if tool == "failed_deliveries":
            _, start, end = tools.resolve_period(args.get("period", "last_week"), args.get("start_date"),
                                                 args.get("end_date"))
            return start, end, hub
        if tool == "staffing_gap":
            return tools.resolve_day(args.get("date", "tomorrow")), hub
        if tool == "early_attrition":
            return hub
        return args.get("section")
    except tools.ToolError:
        return "invalid"


def get(obj, path: str):
    for part in path.split("."):
        obj = obj[int(part)] if isinstance(obj, list) else obj[part]
    return obj


def found(value, answer: str) -> bool:
    if isinstance(value, list):
        return all(found(v, answer) for v in value)
    if isinstance(value, (int, float)):
        return any(abs(r - value) < 1e-9 for _, tok in numbers(answer) for r in readings(tok))
    return fold(str(value)) in fold(answer)


def score(item: dict, res: dict, db) -> dict:
    called = [c for c in res["tool_calls"] if c["tool"] == item.get("tool")]
    tool_ok = args_ok = None
    if item.get("tool"):
        tool_ok = bool(called)
        wants = item["args"] if isinstance(item["args"], list) else [item["args"]]  # list = any of these is right
        args_ok = any(canonical(c["tool"], c["args"]) == canonical(item["tool"], w) for c in called for w in wants)
    answer = res["answer"]
    missing = []
    if item.get("refuse"):
        answer_ok = any(m in fold(answer) for m in REFUSAL)
        if not answer_ok:
            missing.append("no refusal")
    else:
        src = item.get("expect_from", item)  # expect_from: values come from this call, the tool is not scored
        args = src["args"][0] if isinstance(src["args"], list) else src["args"]
        expected, _ = tools.run_tool(src["tool"], args, db)
        for spec in item["expect"]:  # "a|b": either value is a right answer
            values = [p[1:] if p.startswith("=") else get(expected, p) for p in spec.split("|")]
            if not any(found(v, answer) for v in values):
                missing.append(spec if spec.startswith("=") else f"{spec}={'|'.join(map(str, values))}")
        answer_ok = not missing
    grounded = res["number_check"]["ok"]
    passed = answer_ok and grounded and tool_ok is not False and args_ok is not False
    return {"tool_ok": tool_ok, "args_ok": args_ok, "answer_ok": answer_ok, "grounded": grounded,
            "pass": passed, "missing": missing}


def rate(items: list, key: str) -> str:
    vals = [i[key] for i in items if i[key] is not None]
    return f"{sum(vals)}/{len(vals)} ({100 * sum(vals) / len(vals):.0f}%)" if vals else "n/a"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--model", default=MODEL)
    p.add_argument("--only", help="comma-separated item ids")
    p.add_argument("--set", default="golden", help="golden (used while building) or holdout (never tuned on)")
    p.add_argument("--runs", type=int, default=1, help="ask each question N times; adds consistency")
    p.add_argument("--temperature", type=float, help=f"sampling temperature (default {agent.TEMPERATURE:g})")
    p.add_argument("--no-playbooks", action="store_true", help="skip the playbook step, to measure what it adds")
    p.add_argument("--name", help="output file name in eval/results/ (default: built from the model and options)")
    a = p.parse_args()
    if a.temperature is not None:
        agent.TEMPERATURE = a.temperature
    golden = [json.loads(line) for line in (HERE / f"{a.set}.jsonl").read_text(encoding="utf-8").splitlines() if line]
    if a.only:
        golden = [g for g in golden if g["id"] in a.only.split(",")]
    db, rows = connect(), []
    out_dir = HERE / "results"
    out_dir.mkdir(exist_ok=True)
    slug = a.name or (a.model.replace(":", "-").replace("/", "-") + ("" if a.set == "golden" else f"-{a.set}")
            + (f"-t{agent.TEMPERATURE:g}" if agent.TEMPERATURE else "") + (f"-x{a.runs}" if a.runs > 1 else "")
            + ("-no-playbooks" if a.no_playbooks else "") + ("-only" if a.only else ""))
    with open(out_dir / f"{slug}.jsonl", "w", encoding="utf-8") as f:
        for run in range(1, a.runs + 1):
            for item in golden:
                res = ask(item["question"], model=a.model, db=db, save_trace=False, playbooks=not a.no_playbooks)
                s = score(item, res, db)
                rows.append({"id": item["id"], "run": run, **s, "blocked": res["blocked"], "seconds": res["seconds"],
                             "model_calls": res["model_calls"],
                             "tokens": res["tokens"]["prompt"] + res["tokens"]["output"],
                             "tools": [c["tool"] for c in res["tool_calls"]], "answer": res["answer"]})
                f.write(json.dumps({"item": item, "run": run, "score": s, "result": res}, ensure_ascii=False) + "\n")
                mark = "PASS" if s["pass"] else "FAIL"
                print(f"{mark} {item['id']:5} {run:2} {res['seconds']:6.1f}s  {', '.join(rows[-1]['tools']) or '-':32} "
                      f"{'; '.join(s['missing'])}", flush=True)

    secs = sorted(r["seconds"] for r in rows)
    answerable = [r for r in rows if not any(g["id"] == r["id"] and g.get("refuse") for g in golden)]
    refusals = [r for r in rows if r not in answerable]
    ids = list(dict.fromkeys(r["id"] for r in rows))
    share = {i: statistics.mean(r["pass"] for r in rows if r["id"] == i) for i in ids}
    consistency = statistics.mean(2 * abs(v - 0.5) for v in share.values())
    n_ans = sum(1 for i in ids if not any(g["id"] == i and g.get("refuse") for g in golden))
    summary = [
        f"# Eval: {a.model} on the {a.set} set" + (f", {a.runs} runs" if a.runs > 1 else ""), "",
        f"{a.set.capitalize()} set: {len(ids)} questions ({n_ans} answerable, {len(ids) - n_ans} where the right answer "
        f"is to refuse). Prompt version `{prompt_version()}`, data date {tools.TODAY}, temperature "
        f"{agent.TEMPERATURE:g}, playbooks {'off' if a.no_playbooks else 'on'}.", "",
        "| Metric | Result |", "|---|---|",
        f"| **Passed (all checks below)** | **{rate(rows, 'pass')}** |",
        f"| Right tool | {rate(rows, 'tool_ok')} |",
        f"| Right arguments | {rate(rows, 'args_ok')} |",
        f"| Expected values in the answer | {rate(answerable, 'answer_ok')} |",
        f"| Refused when it should | {rate(refusals, 'answer_ok')} |",
        f"| Every number grounded in a tool result | {rate(rows, 'grounded')} |",
        f"| Answers blocked by the number check (shown as 'can't verify') | {sum(r['blocked'] for r in rows)} |",
        f"| Latency, median / slowest | {statistics.median(secs):.1f} s / {secs[-1]:.1f} s |",
        f"| Model calls per question, average | {statistics.mean(r['model_calls'] for r in rows):.1f} |",
        f"| Tokens per question, average | {statistics.mean(r['tokens'] for r in rows):,.0f} |",
    ]
    yn = {True: "yes", False: "**no**", None: "-"}
    if a.runs > 1:
        summary.insert(-3, f"| Consistency (same verdict on every run) | {100 * consistency:.0f}% |")
    head = len(summary)
    if a.runs > 1:
        summary += ["", "| Id | Runs passed | Consistency | Median seconds | Misses (runs) |", "|---|---|---|---|---|"]
        for i in ids:
            mine = [r for r in rows if r["id"] == i]
            fails = ["; ".join(r["missing"]) or "tool, arguments or number check" for r in mine if not r["pass"]]
            misses = statistics.multimode(fails) if fails else []
            summary.append(f"| {i} | {sum(r['pass'] for r in mine)}/{len(mine)} | {100 * 2 * abs(share[i] - 0.5):.0f}% | "
                           f"{statistics.median(r['seconds'] for r in mine):.1f} | {' / '.join(misses)} |")
    else:
        summary += ["", "| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |", "|---|---|---|---|---|---|---|---|"]
        for r in rows:
            summary.append(f"| {r['id']} | {yn[r['pass']]} | {yn[r['tool_ok']]} | {yn[r['args_ok']]} | "
                           f"{yn[r['answer_ok']]} | {yn[r['grounded']]} | {r['seconds']} | {'; '.join(r['missing'])} |")
    (out_dir / f"{slug}.md").write_text("\n".join(summary) + "\n", encoding="utf-8")
    print("\n" + "\n".join(summary[:head]))


if __name__ == "__main__":
    main()
