"""The agent's tools: fixed, tested queries over the cleaned database.

The model picks a tool and its arguments. Every number comes from the SQL here,
already rounded, including differences and dates ("last week", "tomorrow"), so
the model never does arithmetic. Each tool returns (result, trace): the result
goes to the model, the trace (SQL, parameters, cleaning rules) goes to the user.
"""
from __future__ import annotations

import datetime as dt
import math
import os
import re
import sqlite3
from typing import Optional

from .clean import HUB_NAMES, REASON_LABELS, ROOT, hub_id
from .playbooks import PLAYBOOKS, run_playbook as _run_playbook

TODAY = dt.date.fromisoformat(os.environ.get("HUBOPS_TODAY", "2026-12-21"))  # the dataset's "today"
HANDBOOK = ROOT / "data" / "docs" / "hub_ops_handbook.md"
PARCELS_PER_SHIPPER, BUFFER = 40, 0.10  # handbook: staffing
FAILED_TARGET_PCT = 10.0  # handbook: failed_deliveries
COHORTS_FROM = "2026-06-01"
PERIODS = ["last_week", "week_before_last", "this_week", "yesterday", "last_4_weeks", "custom"]


class ToolError(Exception):
    pass


def pct(part: float, whole: float) -> Optional[float]:
    return round(100 * part / whole, 1) if whole else None


def resolve_hub(hub: Optional[str]) -> Optional[str]:
    if not hub or fold_all(hub) in ("all", "allhubs"):
        return None
    found = hub_id(hub)
    if not found:
        raise ToolError(f"Unknown hub {hub!r}. Give one hub, or leave it out for all hubs: " + ", ".join(f"{n} ({i})" for i, n in HUB_NAMES.items()))
    return found


def fold_all(text: str) -> str:
    return re.sub(r"[^a-z]", "", text.lower())


def resolve_period(period: str, start_date: Optional[str], end_date: Optional[str]) -> tuple:
    monday = TODAY - dt.timedelta(TODAY.weekday())
    if period == "custom" or (start_date and end_date):
        try:
            start, end = dt.date.fromisoformat(start_date), dt.date.fromisoformat(end_date)
        except (TypeError, ValueError):
            raise ToolError("custom period needs start_date and end_date as YYYY-MM-DD")
        if start > end:
            raise ToolError(f"start_date {start} is after end_date {end}")
        return f"{start} to {end}", start, end
    spans = {
        "last_week": ("last week", monday - dt.timedelta(7), monday - dt.timedelta(1)),
        "week_before_last": ("the week before last", monday - dt.timedelta(14), monday - dt.timedelta(8)),
        "this_week": ("this week so far", monday, TODAY),
        "yesterday": ("yesterday", TODAY - dt.timedelta(1), TODAY - dt.timedelta(1)),
        "last_4_weeks": ("the last 4 weeks", monday - dt.timedelta(28), monday - dt.timedelta(1)),
    }
    if period not in spans:
        raise ToolError(f"Unknown period {period!r}. Use one of: {', '.join(PERIODS)}")
    label, start, end = spans[period]
    return f"{label} ({start} to {end})", start, end


def resolve_day(date: str) -> dt.date:
    words = {"today": 0, "tomorrow": 1, "day_after_tomorrow": 2}
    if date in words:
        return TODAY + dt.timedelta(words[date])
    try:
        return dt.date.fromisoformat(date)
    except ValueError:
        raise ToolError("date must be 'today', 'tomorrow', 'day_after_tomorrow' or YYYY-MM-DD")


# ---- failed deliveries ------------------------------------------------------
FD_BY_HUB = """SELECT hub_id, COUNT(*) AS attempts, SUM(status = 'FAILED') AS failed
FROM scans WHERE duplicate_of IS NULL AND status <> 'UNKNOWN' AND scan_date BETWEEN :start AND :end
  AND (:hub IS NULL OR hub_id = :hub)
GROUP BY hub_id"""
FD_REASONS = """SELECT reason_code, COUNT(*) AS n
FROM scans WHERE duplicate_of IS NULL AND status = 'FAILED' AND scan_date BETWEEN :start AND :end
  AND (:hub IS NULL OR hub_id = :hub)
GROUP BY reason_code ORDER BY n DESC"""
FD_DUPLICATES = """SELECT COUNT(*) FROM scans
WHERE duplicate_of IS NOT NULL AND scan_date BETWEEN :start AND :end AND (:hub IS NULL OR hub_id = :hub)"""
FD_UNKNOWN = """SELECT COUNT(*) FROM scans
WHERE duplicate_of IS NULL AND status = 'UNKNOWN' AND scan_date BETWEEN :start AND :end AND (:hub IS NULL OR hub_id = :hub)"""
FD_ODD_DAYS = """SELECT subject, day, value, usual FROM alerts
WHERE kind = 'scans' AND day BETWEEN :start AND :end AND (:hub IS NULL OR subject = :hub)"""
DATA_RANGE = "SELECT MIN(scan_date), MAX(scan_date) FROM scans"


def failed_deliveries(db: sqlite3.Connection, period: str = "last_week", hub: Optional[str] = None,
                      start_date: Optional[str] = None, end_date: Optional[str] = None) -> tuple:
    label, start, end = resolve_period(period, start_date, end_date)
    hid = resolve_hub(hub)

    def totals(s: dt.date, e: dt.date) -> tuple:
        rows = db.execute(FD_BY_HUB, {"start": s.isoformat(), "end": e.isoformat(), "hub": hid}).fetchall()
        attempts, failed = sum(r["attempts"] for r in rows), sum(r["failed"] for r in rows)
        return rows, attempts, failed

    params = {"start": start.isoformat(), "end": end.isoformat(), "hub": hid}
    trace = {"sql": [FD_BY_HUB, FD_REASONS, FD_DUPLICATES, FD_UNKNOWN, FD_ODD_DAYS], "params": params, 
             "rules": ["T1", "S1", "S2", "D1", "R1", "R2", "R3"]}
    rows, attempts, failed = totals(start, end)
    first, last = db.execute(DATA_RANGE).fetchone()
    result = {"period": label, "hub": HUB_NAMES[hid] if hid else "all hubs"}
    if not attempts:
        result["note"] = f"No delivery scans in this period. Scan data covers {first} to {last}."
        return result, trace
    result.update({"attempts": attempts, "failed": failed, "failed_rate_pct": pct(failed, attempts),
                   "target_pct": FAILED_TARGET_PCT})
    result["vs_target_pct_points"] = round(result["failed_rate_pct"] - FAILED_TARGET_PCT, 1)  # no subtracting
    days = (end - start).days + 1
    p_start, p_end = start - dt.timedelta(days), start - dt.timedelta(1)
    whole = p_start.isoformat() >= first  # a period the scans only partly cover is not a fair comparison
    p_rows, p_attempts, p_failed = totals(p_start, p_end) if whole else ([], 0, 0)
    prev_by_hub = {r["hub_id"]: pct(r["failed"], r["attempts"]) for r in p_rows}
    if p_attempts:
        result["previous_period"] = {"period": f"{p_start} to {p_end}", "attempts": p_attempts, "failed": p_failed,
                                     "failed_rate_pct": pct(p_failed, p_attempts)}
        result["change_pct_points"] = round(result["failed_rate_pct"] - pct(p_failed, p_attempts), 1)
    if not hid:
        by_hub = sorted(({"hub": HUB_NAMES[r["hub_id"]], "attempts": r["attempts"], "failed": r["failed"],
                          "failed_rate_pct": pct(r["failed"], r["attempts"])} for r in rows),
                        key=lambda h: -h["failed_rate_pct"])
        for h, r in zip(by_hub, sorted(rows, key=lambda r: -pct(r["failed"], r["attempts"]))):
            if prev_by_hub.get(r["hub_id"]) is not None:  # so the model never has to subtract
                h["previous_failed_rate_pct"] = prev_by_hub[r["hub_id"]]
                h["change_pct_points"] = round(h["failed_rate_pct"] - prev_by_hub[r["hub_id"]], 1)
        result["by_hub"] = by_hub
        result["highest_rate_hub"] = by_hub[0]["hub"]
    reasons = {r["reason_code"]: r["n"] for r in db.execute(FD_REASONS, params)}
    no_reason, unclassified = reasons.pop("not_recorded", 0), reasons.pop("unclassified", 0)
    result["top_reasons"] = [{"reason": REASON_LABELS[code], "failed": n, "share_of_failed_pct": pct(n, failed)}
                             for i, (code, n) in enumerate(reasons.items())
                             if i < 5 or code == "out_of_time"]  # the expert rules always need this one
    result["failed_without_reason_pct"] = pct(no_reason, failed)
    duplicates = db.execute(FD_DUPLICATES, params).fetchone()[0]
    result["data_notes"] = [f"{duplicates} duplicate re-uploaded scans left out (rule D1)",
                            f"{no_reason} failed scans have no reason recorded (rule R2)",
                            f"{unclassified} failed scans have a reason that could not be classified (rule R3)"]
    unknown = db.execute(FD_UNKNOWN, params).fetchone()[0]
    if unknown:
        result["data_notes"].append(f"{unknown} scans have a status that is neither delivered nor failed, not counted (rule S2)")
    result["data_notes"] += [f"{HUB_NAMES[r['subject']]}: {r['value']:.0f} scans on {r['day']}, usually {r['usual']:.0f} a day, "
                             "so some may be missing or sent twice" for r in db.execute(FD_ODD_DAYS, params)]
    if start.isoformat() < first or end.isoformat() > last:
        result["data_notes"].append(f"Scan data only covers {first} to {last}")
    if not whole and p_end.isoformat() >= first:
        result["data_notes"].append(f"Not compared with the period before: scans only start on {first}")
    trace["rows"] = attempts
    return result, trace


# ---- staffing ---------------------------------------------------------------
ST_ROSTER = """SELECT hub_id, SUM(fte) AS confirmed, SUM(fte IS NULL) AS unconfirmed
FROM roster WHERE roster_date = :day AND excluded_by IS NULL GROUP BY hub_id"""
ST_FORECAST = "SELECT hub_id, parcels, usual, flagged_by FROM forecast WHERE forecast_date = :day"
ST_EXCLUDED = """SELECT excluded_by, hub_id, shipper_id, shipper_raw FROM roster
WHERE roster_date = :day AND excluded_by IS NOT NULL ORDER BY excluded_by"""
ROSTER_RANGE = "SELECT MIN(roster_date), MAX(roster_date) FROM roster"
EXCLUDED_WHY = {"C1": "is on the roster but HR says they have left, so not counted", "C2": "is on the roster but not in HR, so not counted",
                "U1": "is listed twice, counted once", "H1": "is on the roster of a hub nobody recognises, so not counted"}


def staffing_gap(db: sqlite3.Connection, date: str = "tomorrow", hub: Optional[str] = None) -> tuple:
    day, hid = resolve_day(date), resolve_hub(hub)
    params = {"day": day.isoformat()}
    trace = {"sql": [ST_ROSTER, ST_FORECAST, ST_EXCLUDED], "params": params, "rules": ["H1", "I1", "U1", "C1", "C2", "M1", "N1", "N2", "M2"]}
    rel = {0: "today", 1: "tomorrow"}.get((day - TODAY).days, "")
    label = f"{day} ({', '.join(x for x in (rel, day.strftime('%A')) if x)})"
    roster = {r["hub_id"]: r for r in db.execute(ST_ROSTER, params)}
    if not roster:
        first, last = db.execute(ROSTER_RANGE).fetchone()
        return {"date": label, "note": f"No roster for this date. Rosters exist for {first} to {last}."}, trace
    forecasts = {r["hub_id"]: r for r in db.execute(ST_FORECAST, params)}
    forecast = {h: r["parcels"] for h, r in forecasts.items()}
    hubs, notes = [], []
    for h in [hid] if hid else list(HUB_NAMES):
        confirmed = (roster[h]["confirmed"] if h in roster else None) or 0.0  # None: every shift is blank
        unconfirmed = roster[h]["unconfirmed"] if h in roster else 0
        row = {"hub": HUB_NAMES[h], "confirmed_shippers": confirmed, "unconfirmed_on_roster": unconfirmed}
        if h not in roster:  # an empty sheet is a missing sheet, not a hub where nobody works
            row["status"] = "unknown: no roster"
            notes.append(f"{HUB_NAMES[h]}: no roster rows for {day}, so nobody can say whether it is short; ask the hub lead for its roster")
        elif h not in forecast:
            row["status"] = "unknown: no forecast"
            notes.append(f"{HUB_NAMES[h]}: no parcel forecast for {day}, so its need is not estimated (rule M2)")
        else:
            required = math.ceil(forecast[h] / PARCELS_PER_SHIPPER)
            target = math.ceil(round(required * (1 + BUFFER), 6))  # 50 * 1.1 is 55.00000000000001
            status = "short" if confirmed < required else "tight" if confirmed < target else "ok"
            row.update({"forecast_parcels": forecast[h], "required_shippers": required, "target_with_buffer": target,
                        "short_by": max(0, math.ceil(required - confirmed)),
                        "below_target_by": max(0, math.ceil(target - confirmed)), "status": status})
            if status == "tight":  # said in words: from the numbers alone qwen3:8b read this as "not short of its target"
                row["status"] = f"tight: {confirmed:g} confirmed is enough for the {required} required, but {row['below_target_by']} below the target of {target}"
            if forecasts[h]["flagged_by"]:
                notes.append(f"{HUB_NAMES[h]}: the forecast of {forecast[h]} parcels is far from the usual {forecasts[h]['usual']} "
                             "a day, so check it with planning before acting on it (rule N2)")
        if unconfirmed:
            notes.append(f"{HUB_NAMES[h]}: {unconfirmed} roster row(s) with no shift, not counted (rule M1)")
        hubs.append(row)
    for r in db.execute(ST_EXCLUDED, params):
        if not hid or r["hub_id"] == hid:
            where = HUB_NAMES.get(r["hub_id"], "unknown hub")
            notes.append(f"{where}: {r['shipper_id'] or repr(r['shipper_raw'])} {EXCLUDED_WHY[r['excluded_by']]} (rule {r['excluded_by']})")
    by = lambda s: [h["hub"] for h in hubs if h["status"].startswith(s)]
    result = {"date": label, "standard": f"{PARCELS_PER_SHIPPER} parcels per shipper per day, {int(BUFFER * 100)}% buffer",
              "hubs": hubs}
    if not hid:  # for one hub these lists would be empty, and qwen3:8b read that as "no hub is short"
        result.update({"short_hubs": by("short"), "tight_hubs": by("tight"), "ok_hubs": by("ok"),
                       "no_forecast_hubs": by("unknown: no forecast")})
    result["data_notes"] = notes
    trace["rows"] = db.execute("SELECT COUNT(*) FROM roster WHERE roster_date = :day AND (:hub IS NULL OR hub_id = :hub)",
                               {**params, "hub": hid}).fetchone()[0]
    return result, trace


# ---- early attrition --------------------------------------------------------
LEFT_30D = "end_date IS NOT NULL AND julianday(end_date) - julianday(start_date) < 30"
AT_COHORTS = f"""SELECT substr(start_date, 1, 7) AS cohort, COUNT(*) AS hired, SUM({LEFT_30D}) AS left_30d
FROM shippers WHERE start_date BETWEEN :since AND :measurable_until AND (:hub IS NULL OR home_hub = :hub)
GROUP BY cohort ORDER BY cohort"""
AT_ALL_HIRES = """SELECT substr(start_date, 1, 7) AS cohort, COUNT(*) AS n FROM shippers
WHERE start_date >= :since AND (:hub IS NULL OR home_hub = :hub) GROUP BY cohort"""
AT_BY_HUB = f"""SELECT home_hub, COUNT(*) AS hired, SUM({LEFT_30D}) AS left_30d
FROM shippers WHERE start_date BETWEEN :recent_from AND :measurable_until GROUP BY home_hub"""
AT_NO_START = "SELECT COUNT(*) FROM shippers WHERE start_date IS NULL AND (:hub IS NULL OR home_hub = :hub)"


def early_attrition(db: sqlite3.Connection, hub: Optional[str] = None) -> tuple:
    hid = resolve_hub(hub)
    until = TODAY - dt.timedelta(30)
    params = {"since": COHORTS_FROM, "measurable_until": until.isoformat(), "hub": hid}
    trace = {"sql": [AT_COHORTS, AT_ALL_HIRES, AT_BY_HUB, AT_NO_START], "params": params, "rules": ["M3"]}
    all_hires = {r["cohort"]: r["n"] for r in db.execute(AT_ALL_HIRES, params)}
    cohorts = []
    for r in db.execute(AT_COHORTS, params):
        c = {"month": r["cohort"], "hired": r["hired"], "left_within_30d": r["left_30d"],
             "rate_pct": pct(r["left_30d"], r["hired"]), "complete": r["hired"] == all_hires[r["cohort"]]}
        if not c["complete"]:  # renamed so the model does not compare it with complete cohorts
            c["rate_so_far_pct"] = c.pop("rate_pct")
            c["note"] = (f"incomplete: only hires up to {until} have had 30 days ({r['hired']} of "
                         f"{all_hires[r['cohort']]}); do not use for the trend")
        cohorts.append(c)
    done = [c for c in cohorts if c["complete"]]
    if len(done) < 2:
        return {"hub": HUB_NAMES[hid] if hid else "all hubs",
                "note": f"No trend yet: it needs two hiring months in which everyone has had 30 days. Hires are counted from {COHORTS_FROM}."}, trace
    change = round(done[-1]["rate_pct"] - done[0]["rate_pct"], 1)
    recent_from = dt.date.fromisoformat(cohorts[-3:][0]["month"] + "-01")  # last 3 hiring months with data
    params["recent_from"] = recent_from.isoformat()
    by_hub = sorted(({"hub": HUB_NAMES[r["home_hub"]], "hired": r["hired"], "left_within_30d": r["left_30d"],
                      "rate_pct": pct(r["left_30d"], r["hired"])} for r in db.execute(AT_BY_HUB, params)),
                    key=lambda h: -h["rate_pct"])
    waiting = sum(n for m, n in all_hires.items()) - sum(c["hired"] for c in cohorts)
    result = {
        "definition": "share of new shippers who left within 30 days of their start date, by hiring month",
        "hub": HUB_NAMES[hid] if hid else "all hubs", "cohorts": cohorts,
        "trend": "rising" if change >= 5 else "falling" if change <= -5 else "flat",
        "trend_basis": f"{done[0]['month']} cohort {done[0]['rate_pct']}% vs {done[-1]['month']} cohort "
                       f"{done[-1]['rate_pct']}% (complete cohorts only)",
        "change_pct_points": change,
        "by_hub_recent": {"hires": f"{recent_from} to {until}", "hubs": by_hub, "highest": by_hub[0]["hub"]},
        "not_measurable_yet": f"{waiting} shippers hired after {until} have not reached 30 days yet",
        "data_notes": [f"{db.execute(AT_NO_START, params).fetchone()[0]} shippers have no start date in HR and are left out (rule M3)"],
    }
    if hid:
        result["data_notes"].append(f"Small numbers: {HUB_NAMES[hid]} hires {min(c['hired'] for c in done)} to {max(c['hired'] for c in done)} "
                                    "shippers a month, so one person leaving moves a month's rate a lot")
    trace["rows"] = sum(c["hired"] for c in cohorts)
    return result, trace


# ---- handbook ---------------------------------------------------------------
def handbook_sections() -> dict:
    sections, name = {}, None
    for line in HANDBOOK.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            name = line[3:].strip()
            sections[name] = []
        elif name:
            sections[name].append(line)
    return {k: "\n".join(v).strip() for k, v in sections.items()}


def read_handbook(db: sqlite3.Connection, section: str) -> tuple:
    sections = handbook_sections()
    if section not in sections:
        raise ToolError(f"Unknown section {section!r}. Sections: {', '.join(sections)}")
    return {"section": section, "text": sections[section]}, {"source": f"data/docs/{HANDBOOK.name} § {section}"}


# ---- expert playbooks -------------------------------------------------------
def run_playbook(db: sqlite3.Connection, name: str, hub: Optional[str] = None) -> tuple:
    try:
        return _run_playbook(db, name, hub, run_tool)
    except ValueError as e:
        raise ToolError(str(e))


# ---- schemas the model sees -------------------------------------------------
HUB_ARG = {"type": "string", "description": "Hub name or ID; leave out for all hubs. Hubs: District 7 (HUB-Q7), "
                                            "Thu Duc (HUB-TD), Binh Thanh (HUB-BT), Go Vap (HUB-GV)."}


def _tool(name: str, description: str, properties: dict, required: Optional[list] = None) -> dict:
    return {"type": "function", "function": {"name": name, "description": description, "parameters": {
        "type": "object", "properties": properties, "required": required or []}}}


TOOL_SCHEMAS = [
    _tool("failed_deliveries",
          "Past failed-delivery rate, counts, change vs the previous period, breakdown by hub, and top failure "
          "reasons for a period. Duplicates are already removed. Past data only: it cannot forecast.",
          {"period": {"type": "string", "enum": PERIODS,
                      "description": "last_week: the most recent full Monday-Sunday week ('tuần trước'). "
                                     "week_before_last: the full week before that ('tuần trước nữa'). "
                                     "this_week: Monday to today. last_4_weeks: the last 4 full weeks. "
                                     "custom: any range, with start_date and end_date."},
           "hub": HUB_ARG,
           "start_date": {"type": "string", "description": "YYYY-MM-DD, only with period 'custom'"},
           "end_date": {"type": "string", "description": "YYYY-MM-DD, only with period 'custom'"}}),
    _tool("staffing_gap",
          "For a day, per hub: the parcel forecast, shippers needed (handbook standard), shippers confirmed on the "
          "roster, and whether the hub is short, tight or ok. Says which hubs have no forecast.",
          {"date": {"type": "string", "description": "'today', 'tomorrow', 'day_after_tomorrow' or YYYY-MM-DD"},
           "hub": HUB_ARG}),
    _tool("early_attrition",
          "Early attrition of new shippers: share who left within 30 days of starting, by hiring month, with the "
          "trend and a recent breakdown by hub.", {"hub": HUB_ARG}),
    _tool("read_handbook",
          "Read a section of the hub operations handbook: the company's rules and definitions, such as how many "
          "parcels one shipper handles a day, what a hub must do when short, the failed-delivery target, what each "
          "failure reason means, and the onboarding rules for new shippers.",
          {"section": {"type": "string", "enum": list(handbook_sections()),
                       "description": "staffing: standard per shipper and buffer; escalation: what to do when short; "
                                      "failed_deliveries: definition and target; reason_codes: what each reason means; "
                                      "onboarding: new-shipper rules and early attrition"}}, ["section"]),
    _tool("run_playbook",
          "Expert diagnosis of hubs: runs the other tools in a fixed order and applies an experienced hub "
          "manager's checks. Use it for why a hub's failed-delivery rate went up (the failure reasons alone miss "
          "staffing and attrition), what is wrong at a hub, or which hub needs attention first.",
          {"name": {"type": "string", "enum": list(PLAYBOOKS),
                    "description": "; ".join(f"{n}: {p['use_when']}" for n, p in PLAYBOOKS.items())},
           "hub": {"type": "string", "description": "Hub name or ID, needed for diagnose_hub. Hubs: District 7 "
                                                    "(HUB-Q7), Thu Duc (HUB-TD), Binh Thanh (HUB-BT), Go Vap (HUB-GV)."}},
          ["name"]),
]
TOOLS = {"failed_deliveries": failed_deliveries, "staffing_gap": staffing_gap,
         "early_attrition": early_attrition, "read_handbook": read_handbook, "run_playbook": run_playbook}


def run_tool(name: str, args: dict, db: sqlite3.Connection) -> tuple:
    """Run one tool call from the model. Bad calls come back as an error the model can read and fix; the trace
    says which check stopped them: the tool list, the argument names or the values."""
    if name not in TOOLS:
        return {"error": f"Unknown tool {name!r}. Tools: {', '.join(TOOLS)}"}, {"refused": "tool"}
    if not isinstance(args, dict):
        return {"error": f"The arguments of {name} must be a JSON object"}, {"refused": "arguments"}
    args = {k: v for k, v in args.items() if v not in (None, "")}
    allowed = TOOL_SCHEMAS[list(TOOLS).index(name)]["function"]["parameters"]["properties"]
    unknown = set(args) - set(allowed)
    if unknown:
        return {"error": f"Unknown argument(s) {sorted(unknown)} for {name}. Allowed: {sorted(allowed)}"}, {"refused": "arguments"}
    try:
        return TOOLS[name](db, **args)
    except ToolError as e:
        return {"error": str(e)}, {"refused": "values"}
    except (TypeError, ValueError, AttributeError, OverflowError) as e:  # a value of the wrong type, such as hub: ["Q7"]
        return {"error": f"Cannot read the arguments of {name}: {e}"}, {"refused": "values"}
