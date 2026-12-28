"""One page of a raw export as JSON: the rows exactly as they arrived, and what cleaning did to each.

For the web UI's "Raw data" view. What arrived is read from the CSV, what the tools use
from the database, so the page cannot tell a different story from the agent.

Run:  python3 -m hubops.raw roster_sheet H1 0       (file, rule or "all", page)
"""
from __future__ import annotations

import csv
import json
import sys

from .clean import DB_PATH, HUB_NAMES, RAW, REASON_LABELS, changed, connect

PAGE = 50
TABLES = {"scans": "scans", "roster_sheet": "roster", "shippers_hr": "shippers", "forecast": "forecast", "hubs": "hubs"}

# Each reader yields (cells, fixes, left out) in file order. A fix is (rule, column, value the tools use).


def scans(rows, db):
    clean = {r["scan_id"]: r for r in db.execute("SELECT * FROM scans")}
    for cells in rows:
        c, fixes = clean[cells[0]], []
        for rule in (c["fixed_by"] or "").split(","):
            if rule == "T1":
                fixes.append((rule, "scanned_at", c["scanned_at"]))
            elif rule == "S1":
                fixes.append((rule, "status", c["status"]))
            elif rule == "S2":
                fixes.append((rule, "status", None))
            elif rule == "D1":
                fixes.append((rule, None, c["duplicate_of"]))
            elif rule:
                fixes.append((rule, "reason_text", REASON_LABELS[c["reason_code"]]))
        yield cells, fixes, bool(c["duplicate_of"]) or c["status"] == "UNKNOWN"


def roster_sheet(rows, db):
    for cells, c in zip(rows, db.execute("SELECT * FROM roster ORDER BY row_no")):
        fixes = []
        if c["hub_raw"] != c["hub_id"]:
            fixes.append(("H1", "hub", c["hub_id"]))
        if c["shipper_raw"] != c["shipper_id"]:
            fixes.append(("I1", "shipper", c["shipper_id"]))
        if c["excluded_by"]:
            fixes.append((c["excluded_by"], None, None))
        elif c["fte"] is None:
            fixes.append(("M1", "shift", None))
        yield cells, fixes, bool(c["excluded_by"]) or c["fte"] is None  # no shift yet: not counted either


def shippers_hr(rows, db):
    for cells in rows:
        yield cells, [("P1", "full_name", None)] + ([] if cells[3] else [("M3", "start_date", None)]), False


def forecast(rows, db):
    clean, out = {(r["forecast_date"], r["hub_id"]): r for r in db.execute("SELECT * FROM forecast")}, []
    for cells in rows:
        c = clean.get((cells[0].strip(), cells[1]))
        if not c:  # a blank cell: shown below, as missing
            continue
        out.append((cells, ([("N1", "forecast_parcels", str(c["parcels"]))] if cells[2] != str(c["parcels"]) else [])
                    + ([("N2", None, str(c["usual"]))] if c["flagged_by"] else []), False))
    days = [r[0] for r in db.execute("SELECT DISTINCT roster_date FROM roster")]
    out += [([day, hub, ""], [("M2", "forecast_parcels", None)], False)  # a row that should be in the file and is not
            for day in days for hub in HUB_NAMES if (day, hub) not in clean]
    hubs = list(HUB_NAMES)
    return sorted(out, key=lambda r: (r[0][0], hubs.index(r[0][1])))


def hubs(rows, db):
    for cells in rows:
        yield cells, [], False


def page(file: str, rule: str = "all", number: int = 0) -> dict:
    db = connect()
    path = RAW / f"{file}.csv"
    if changed(path) > DB_PATH.stat().st_mtime:  # connect() tried, and kept the last good database
        raise ValueError(f"{path.name} has changed but could not be read, so the agent still uses the last good data. "
                         "To see which row: python3 -m hubops.clean")
    with open(path, encoding="utf-8", newline="") as f:
        lines = filter(None, csv.reader(f))  # no empty lines
        columns = next(lines)
        found = [row for row in {"scans": scans, "roster_sheet": roster_sheet, "shippers_hr": shippers_hr,
                                 "forecast": forecast, "hubs": hubs}[file](lines, db)
                 if rule == "all" or any(fix[0] == rule for fix in row[1])]
    log = db.execute("SELECT source, rule, rows FROM cleaning_log WHERE rows > 0").fetchall()
    return {
        "files": [{"file": name, "rows": db.execute(f"SELECT count(*) FROM {table}").fetchone()[0],
                   "problems": [{"rule": r["rule"], "rows": r["rows"]} for r in log if r["source"] == name]}
                  for name, table in TABLES.items()],
        "unrecognised": [dict(r) for r in db.execute("SELECT * FROM unrecognised")],
        "alerts": [dict(r) for r in db.execute("SELECT * FROM alerts")]
                  + [{"kind": "forecast", "subject": r["hub_id"], "day": r["forecast_date"], "value": r["parcels"], "usual": r["usual"]}
                     for r in db.execute("SELECT * FROM forecast WHERE flagged_by = 'N2'")],
        "columns": columns, "total": len(found), "added": sum(any(fix[0] == "M2" for fix in row[1]) for row in found), "page_size": PAGE,
        "rows": [{"cells": cells, "fixes": [{"rule": r, "column": c, "to": to} for r, c, to in fixes], "left_out": out}
                 for cells, fixes, out in found[number * PAGE:(number + 1) * PAGE]],
    }


if __name__ == "__main__":
    name, which, at = sys.argv[1:4]
    try:
        print(json.dumps(page(name, which, int(at)), ensure_ascii=False))
    except ValueError as e:
        raise SystemExit(str(e))
