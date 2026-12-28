"""Expert playbooks: what an experienced hub manager checks, kept as data and run by code.

  knowledge/rules.json      what the expert concludes from the numbers: the expert's own words, a check
                            code can evaluate, the finding, the next step, and where the rule comes from
  knowledge/playbooks.json  which tools to run in which order and which rules to apply; a playbook can
                            run another one for every hub (monday_review runs diagnose_hub on each)

The model only picks a playbook and writes up what it returns. The parts that must be right (the facts,
the checks, the ranking) are code, so the same question gets the same diagnosis on every run.
"""
from __future__ import annotations

import json
import operator
import re
import string
from typing import Callable, Optional

from .clean import HUB_NAMES, ROOT, hub_id

KNOWLEDGE = ROOT / "knowledge"
SEVERITY = {3: "act today", 2: "this week", 1: "watch"}
CHECK = re.compile(r"^([a-z_]+) (>=|<=|==|!=|>|<) ([a-z_]+|-?\d+(?:\.\d+)?)$")
OPS = {">=": operator.ge, "<=": operator.le, "==": operator.eq, "!=": operator.ne, ">": operator.gt, "<": operator.lt}
OUT_OF_TIME = "shipper ran out of time"
NOTE = ("The first sentence of the answer gives the rate last week, the rate the week before and the change, as in the "
        "headline. Findings are listed most urgent first: report every 'act today' finding with its next step, even when "
        "the question is about something else. They come from the expert rules in knowledge/rules.json, applied by code. "
        "Next steps are recommendations for the hub manager to approve: the agent does not act on them.")


def _share(result: dict, reason: str) -> Optional[float]:
    if "top_reasons" not in result:
        return None
    return next((r["share_of_failed_pct"] for r in result["top_reasons"] if r["reason"] == reason), 0.0)


def _diff(a: Optional[float], b: Optional[float]) -> Optional[float]:
    return None if a is None or b is None else round(a - b, 1)


def facts(steps: dict, hub: str) -> dict:
    """The named facts rules may use, read from the step results of diagnose_hub. None means not available."""
    last, prev, staff, attr = (steps.get(k, {}) for k in ("last", "prev", "staff", "attr"))
    row = (staff.get("hubs") or [{}])[0]
    recent = (attr.get("by_hub_recent") or {}).get("hubs", [])
    mine = next((h for h in recent if h["hub"] == hub), {})
    hired, left = sum(h["hired"] for h in recent), sum(h["left_within_30d"] for h in recent)
    f = {"rate": last.get("failed_rate_pct"), "rate_prev": prev.get("failed_rate_pct"),
         "rate_change": last.get("change_pct_points"), "target": last.get("target_pct"),
         "no_reason_pct": last.get("failed_without_reason_pct"),
         "time_share": _share(last, OUT_OF_TIME), "time_share_prev": _share(prev, OUT_OF_TIME),
         "required": row.get("required_shippers"), "confirmed": row.get("confirmed_shippers"),
         "short_by": row.get("short_by"), "below_target_by": row.get("below_target_by"),
         "target_with_buffer": row.get("target_with_buffer"),
         "forecast_missing": int(row["status"] == "unknown: no forecast") if "status" in row else None,
         "attrition_rate": mine.get("rate_pct"), "attrition_company": round(100 * left / hired, 1) if hired else None}
    f["above_target_by"] = _diff(f["rate"], f["target"])
    f["time_share_change"] = _diff(f["time_share"], f["time_share_prev"])
    f["attrition_vs_company"] = _diff(f["attrition_rate"], f["attrition_company"])
    return f


FACT_NAMES = set(facts({}, ""))


def headline(f: dict) -> str:
    """The rate in one sentence: left to pick it out of the facts, qwen3:8b explained a rise without saying to what."""
    if f["rate"] is None:
        return "No deliveries last week."
    moved = f["rate_change"]
    change = ("" if moved is None else ", the same as the week before" if moved == 0 else
              f", {'up' if moved > 0 else 'down'} {abs(moved)} points from {f['rate_prev']}% the week before")
    return f"{f['rate']}% of deliveries failed last week{change}. The target is {f['target']}%."


def check(rule: dict, f: dict) -> Optional[bool]:
    """True when every condition holds, False when one fails, None when a fact it needs is missing."""
    results = []
    for cond in rule["when"]:
        name, op, other = CHECK.match(cond).groups()
        a, b = f[name], f[other] if other in FACT_NAMES else float(other)
        results.append(None if a is None or b is None else OPS[op](a, b))
    return False if False in results else None if None in results else True


def load(folder=KNOWLEDGE) -> tuple:
    """Read and validate knowledge/: a typo there fails here and in the tests, not in front of a hub manager."""
    rules = {r["id"]: r for r in json.loads((folder / "rules.json").read_text(encoding="utf-8"))}
    plays = {p["name"]: p for p in json.loads((folder / "playbooks.json").read_text(encoding="utf-8"))}
    for r in rules.values():
        for cond in r["when"]:
            m = CHECK.match(cond)
            if not m or m[1] not in FACT_NAMES or not (m[3] in FACT_NAMES or m[3][-1].isdigit()):
                raise ValueError(f"rule {r['id']}: cannot read {cond!r}. Facts: {', '.join(sorted(FACT_NAMES))}")
        unknown = {f for _, f, _, _ in string.Formatter().parse(r["finding"]) if f} - FACT_NAMES
        if unknown or r["severity"] not in SEVERITY:
            raise ValueError(f"rule {r['id']}: unknown fact(s) {sorted(unknown)} or severity {r['severity']}")
    for p in plays.values():
        if set(p.get("rules", [])) - set(rules) or p.get("for_each_hub", p["name"]) not in plays:
            raise ValueError(f"playbook {p['name']}: unknown rule or playbook")
    return rules, plays


RULES, PLAYBOOKS = load()


def _diagnose(db, play: dict, hid: str, run_tool: Callable, cache: dict) -> dict:
    results = {}
    for step in play["steps"]:
        args = {k: v.format(hub=hid) for k, v in step["args"].items()}
        key = (step["tool"], json.dumps(args, sort_keys=True))
        if key not in cache:  # early_attrition covers all hubs: run it once per review
            cache[key] = run_tool(step["tool"], args, db)
        result = cache[key][0]
        if "error" in result:
            raise ValueError(f"step {step['as']!r} failed: {result['error']}")
        results[step["as"]] = result
    f, findings, not_checked = facts(results, HUB_NAMES[hid]), [], []
    for rid in play["rules"]:
        rule, hit = RULES[rid], check(RULES[rid], f)
        if hit is None:
            not_checked.append(rid)
        elif hit:
            findings.append({"rule": rid, "severity": rule["severity"], "finding": rule["finding"].format(**f),
                             "next_step": rule["next_step"], "source": rule["source"]})
    findings.sort(key=lambda x: -x["severity"])
    priority = sum(x["severity"] for x in findings)
    for x in findings:
        x["severity"] = SEVERITY[x["severity"]]
    return {"hub": HUB_NAMES[hid], "headline": headline(f), "priority": priority, "findings": findings or "nothing flagged by the rules",
            "facts": {k: v for k, v in f.items() if v is not None}, "not_checked_missing_data": not_checked}


def lookups(name: str, hub: Optional[str] = None) -> list:
    """The tool calls a playbook makes, in order, each one once, so a view can show them as they happen."""
    play, calls = PLAYBOOKS.get(name, {}), []
    steps = PLAYBOOKS.get(play.get("for_each_hub"), play).get("steps", [])
    for hid in HUB_NAMES if "for_each_hub" in play else filter(None, [hub_id(hub or "")]):
        for step in steps:
            call = {"tool": step["tool"], **{k: v.format(hub=hid) for k, v in step["args"].items()}}
            if call not in calls:
                calls.append(call)
    return calls


def _rank(h: dict) -> tuple:
    """Most urgent first: a hub that must act today comes before any number of smaller findings."""
    worst = {name: n for n, name in SEVERITY.items()}[h["findings"][0]["severity"]] if h["priority"] else 0  # sorted: first is worst
    return -worst, -h["priority"], -h["facts"].get("rate", 0)


def run_playbook(db, name: str, hub: Optional[str], run_tool: Callable) -> tuple:
    if name not in PLAYBOOKS:
        raise ValueError(f"Unknown playbook {name!r}. Playbooks: {', '.join(PLAYBOOKS)}")
    play, cache = PLAYBOOKS[name], {}
    if "for_each_hub" in play:
        sub = PLAYBOOKS[play["for_each_hub"]]
        hubs = sorted((_diagnose(db, sub, h, run_tool, cache) for h in HUB_NAMES), key=_rank)
        result = {"playbook": name, "plan": f"{sub['name']} on every hub, ranked by the severity of its findings",
                  "steps_per_hub": [s["task"] for s in sub["steps"]], "hubs": hubs, "note": NOTE}
    else:
        hid = hub_id(hub or "")
        if not hid:
            raise ValueError(f"Playbook {name} needs a hub. Hubs: "
                             + ", ".join(f"{n} ({i})" for i, n in HUB_NAMES.items()))
        result = {"playbook": name, "steps": [s["task"] for s in play["steps"]],
                  **_diagnose(db, play, hid, run_tool, cache), "note": NOTE}
    traces = [t for _, t in cache.values()]
    trace = {"source": "knowledge/playbooks.json, knowledge/rules.json",
             "rows": sum(t.get("rows", 0) for t in traces),
             "rules": sorted({r for t in traces for r in t.get("rules", [])}),
             "sql": list(dict.fromkeys(q for t in traces for q in t.get("sql", []))),
             "params": [{"tool": tool, **json.loads(args)} for tool, args in cache]}
    return result, trace
