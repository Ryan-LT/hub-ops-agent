"""The agent's tools: fixed, tested queries over the cleaned database.

The model picks a tool and its arguments. Every number comes from the SQL here,
already rounded, including differences and dates ("last week", "tomorrow"), so
the model never does arithmetic. Each tool returns (result, trace): the result
goes to the model, the trace (SQL, parameters, cleaning rules) goes to the user.
"""
from __future__ import annotations

import datetime as dt
import os
import re
import sqlite3
from typing import Optional

from .clean import HUB_NAMES, REASON_LABELS, hub_id

TODAY = dt.date.fromisoformat(os.environ.get("HUBOPS_TODAY", "2026-12-21"))  # the dataset's "today"
PARCELS_PER_SHIPPER, BUFFER = 40, 0.10  # handbook: staffing
FAILED_TARGET_PCT = 10.0  # handbook: failed_deliveries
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
        raise ToolError(f"Unknown hub {hub!r}. Hubs: " + ", ".join(f"{n} ({i})" for i, n in HUB_NAMES.items()))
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


# ---- failed deliveries ------------------------------------------------------
FD_BY_HUB = """SELECT hub_id, COUNT(*) AS attempts, SUM(status = 'FAILED') AS failed
FROM scans WHERE duplicate_of IS NULL AND scan_date BETWEEN :start AND :end AND (:hub IS NULL OR hub_id = :hub)
GROUP BY hub_id"""
FD_REASONS = """SELECT reason_code, COUNT(*) AS n
FROM scans WHERE duplicate_of IS NULL AND status = 'FAILED' AND scan_date BETWEEN :start AND :end
  AND (:hub IS NULL OR hub_id = :hub)
GROUP BY reason_code ORDER BY n DESC"""
FD_DUPLICATES = """SELECT COUNT(*) FROM scans
WHERE duplicate_of IS NOT NULL AND scan_date BETWEEN :start AND :end AND (:hub IS NULL OR hub_id = :hub)"""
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
    trace = {"sql": [FD_BY_HUB, FD_REASONS, FD_DUPLICATES], "params": params, "rules": ["T1", "S1", "D1", "R1", "R2", "R3"]}
    rows, attempts, failed = totals(start, end)
    first, last = db.execute(DATA_RANGE).fetchone()
    result = {"period": label, "hub": HUB_NAMES[hid] if hid else "all hubs"}
    if not attempts:
        result["note"] = f"No delivery scans in this period. Scan data covers {first} to {last}."
        return result, trace
    result.update({"attempts": attempts, "failed": failed, "failed_rate_pct": pct(failed, attempts),
                   "target_pct": FAILED_TARGET_PCT})
    days = (end - start).days + 1
    p_start, p_end = start - dt.timedelta(days), start - dt.timedelta(1)
    _, p_attempts, p_failed = totals(p_start, p_end)
    if p_attempts:
        result["previous_period"] = {"period": f"{p_start} to {p_end}", "attempts": p_attempts, "failed": p_failed,
                                     "failed_rate_pct": pct(p_failed, p_attempts)}
        result["change_pct_points"] = round(result["failed_rate_pct"] - pct(p_failed, p_attempts), 1)
    if not hid:
        by_hub = sorted(({"hub": HUB_NAMES[r["hub_id"]], "attempts": r["attempts"], "failed": r["failed"],
                          "failed_rate_pct": pct(r["failed"], r["attempts"])} for r in rows),
                        key=lambda h: -h["failed_rate_pct"])
        result["by_hub"] = by_hub
        result["highest_rate_hub"] = by_hub[0]["hub"]
    reasons = {r["reason_code"]: r["n"] for r in db.execute(FD_REASONS, params)}
    no_reason, unclassified = reasons.pop("not_recorded", 0), reasons.pop("unclassified", 0)
    result["top_reasons"] = [{"reason": REASON_LABELS[code], "failed": n, "share_of_failed_pct": pct(n, failed)}
                             for code, n in list(reasons.items())[:5]]
    duplicates = db.execute(FD_DUPLICATES, params).fetchone()[0]
    result["data_notes"] = [f"{duplicates} duplicate re-uploaded scans left out (rule D1)",
                            f"{no_reason} failed scans have no reason recorded (rule R2)",
                            f"{unclassified} failed scans have a reason that could not be classified (rule R3)"]
    if start.isoformat() < first or end.isoformat() > last:
        result["data_notes"].append(f"Scan data only covers {first} to {last}")
    trace["rows"] = attempts
    return result, trace


# ---- schemas the model sees -------------------------------------------------
HUB_ARG = {"type": "string", "description": "Hub name or ID; leave out for all hubs. Hubs: District 7 (HUB-Q7), "
                                            "Thu Duc (HUB-TD), Binh Thanh (HUB-BT), Go Vap (HUB-GV)."}


def _tool(name: str, description: str, properties: dict, required: Optional[list] = None) -> dict:
    return {"type": "function", "function": {"name": name, "description": description, "parameters": {
        "type": "object", "properties": properties, "required": required or []}}}


TOOL_SCHEMAS = [
    _tool("failed_deliveries",
          "Failed-delivery rate, counts, change vs the previous period, breakdown by hub, and top failure reasons "
          "for a period. Duplicates are already removed.",
          {"period": {"type": "string", "enum": PERIODS, "description": "Which period; default last_week."},
           "hub": HUB_ARG,
           "start_date": {"type": "string", "description": "YYYY-MM-DD, only with period 'custom'"},
           "end_date": {"type": "string", "description": "YYYY-MM-DD, only with period 'custom'"}}),
]
TOOLS = {"failed_deliveries": failed_deliveries}


def run_tool(name: str, args: dict, db: sqlite3.Connection) -> tuple:
    """Run one tool call from the model. Bad calls come back as an error the model can read and fix."""
    if name not in TOOLS:
        return {"error": f"Unknown tool {name!r}. Tools: {', '.join(TOOLS)}"}, {}
    args = {k: v for k, v in (args or {}).items() if v not in (None, "")}
    allowed = TOOL_SCHEMAS[list(TOOLS).index(name)]["function"]["parameters"]["properties"]
    unknown = set(args) - set(allowed)
    if unknown:
        return {"error": f"Unknown argument(s) {sorted(unknown)} for {name}. Allowed: {sorted(allowed)}"}, {}
    try:
        return TOOLS[name](db, **args)
    except ToolError as e:
        return {"error": str(e)}, {}
