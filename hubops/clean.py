"""Turn the raw exports into one SQLite file the tools can trust, and log every fix.

Nothing is deleted or guessed: bad rows stay in the database, flagged with the
rule that caught them, so any number can be traced back to the rows behind it.

Run:  python3 -m hubops.clean
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import logging
import os
import re
import sqlite3
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
DB_PATH = ROOT / "build" / "hubops.db"
UNREADABLE = (ValueError, KeyError, OSError, csv.Error, sqlite3.Error)  # what an export nobody can read raises
VIETNAM = dt.timezone(dt.timedelta(hours=7))
DEDUP_WINDOW_S = 300  # re-uploads land seconds apart; a real re-attempt is the next day

HUB_NAMES = {"HUB-Q7": "District 7", "HUB-TD": "Thu Duc", "HUB-BT": "Binh Thanh", "HUB-GV": "Go Vap"}
HUB_ALIASES = {"q7": "HUB-Q7", "quan7": "HUB-Q7", "district7": "HUB-Q7",
               "td": "HUB-TD", "thuduc": "HUB-TD", "bt": "HUB-BT", "binhthanh": "HUB-BT",
               "gv": "HUB-GV", "govap": "HUB-GV"}
HUB_WORDS = re.compile(r"\b(?:hub ?)?(q ?7|quan ?7|district ?7|td|thu ?duc|bt|binh ?thanh|gv|go ?vap)\b(?! \d)")
REASON_LABELS = {
    "customer_unreachable": "customer unreachable", "rescheduled": "customer asked to reschedule",
    "wrong_address": "wrong address", "refused": "customer refused", "cod_not_ready": "no cash for COD",
    "out_of_time": "shipper ran out of time", "weather": "weather",
    "not_recorded": "no reason recorded", "unclassified": "unclassified",
}
REASON_RULES = [  # checked in order; keywords match at a word start, on accent-free lowercase text
    ("wrong_address", ["dia chi", "tim thay nha", "wrong address", "address"]),
    ("customer_unreachable", ["nghe may", "bat may", "goi ko duoc", "goi khong duoc", "thue bao",
                              "no answer", "not reachable", "unreachable"]),
    ("rescheduled", ["hen", "vang", "reschedul", "not home"]),
    ("refused", ["tu choi", "bom hang", "refus"]),
    ("cod_not_ready", ["du tien", "co tien", "het tien", "thieu tien", "tien mat", "cod", "cash"]),
    ("out_of_time", ["het gio", "kip", "qua tai", "out of time"]),
    ("weather", ["mua lon", "mua to", "mua bao", "troi mua", "ngap", "flood", "rain"]),
]
STATUS_WORDS = {"delivered": "DELIVERED", "failed": "FAILED", "fail": "FAILED"}
AM, PM = frozenset(["am"]), frozenset(["pm"])
SHIFT_WORDS = {"full": AM | PM, "fullday": AM | PM, "cangay": AM | PM,
               "sang": AM, "am": AM, "morning": AM, "chieu": PM, "pm": PM, "afternoon": PM}

RULES = {
    "T1": ("scans", "Old app version writes dd/mm/yyyy HH:MM: parsed day-first, stored as ISO"),
    "S1": ("scans", "Status in mixed case ('failed', 'Fail'): normalised to DELIVERED / FAILED"),
    "S2": ("scans", "Status that is neither delivered nor failed ('RETURNED'): coded UNKNOWN, left out of every metric"),
    "D1": ("scans", "Same parcel, shipper and status re-uploaded within 5 minutes (offline re-sync): "
                    "first kept, rest flagged and left out of every metric"),
    "R1": ("scans", "Free-text failure reason (Vietnamese, unaccented, English) mapped to a reason code by keyword"),
    "R2": ("scans", "Failed scan with no reason: coded not_recorded, never guessed"),
    "R3": ("scans", "Reason text matching no keyword: coded unclassified, listed so the map can be extended"),
    "P1": ("shippers_hr", "Full names dropped: no tool needs personal data"),
    "M3": ("shippers_hr", "No start date in HR: left out of 30-day attrition cohorts"),
    "H1": ("roster_sheet", "Hub written many ways ('Q7', 'hub q7', 'Quận 7'): mapped to the hub ID"),
    "I1": ("roster_sheet", "Hand-typed shipper ID ('sp-42', '42', 'SP 0042'): normalised to SP0042"),
    "U1": ("roster_sheet", "Same shipper listed twice on the same day: counted once"),
    "C2": ("roster_sheet", "Shipper ID not in HR: not counted, listed for the hub lead"),
    "C1": ("roster_sheet", "On the roster but HR says they have left: HR wins on employment, not counted"),
    "M1": ("roster_sheet", "No shift entered: counted as unconfirmed, not as capacity"),
    "N1": ("forecast", "Parcel count exported as text ('812.0'): parsed to a whole number"),
    "N2": ("forecast", "Less than half or more than twice the hub's usual day: used as it is, with a warning in the answer"),
    "M2": ("forecast", "No forecast for a hub and day: staffing need not estimated (never imputed)"),
}

SCHEMA = """
CREATE TABLE hubs(hub_id TEXT PRIMARY KEY, hub_name TEXT);
CREATE TABLE shippers(shipper_id TEXT PRIMARY KEY, home_hub TEXT, start_date TEXT, end_date TEXT, contract TEXT);
CREATE TABLE scans(scan_id TEXT PRIMARY KEY, parcel_id TEXT, shipper_id TEXT, hub_id TEXT,
                   scanned_at TEXT, scan_date TEXT, status TEXT, reason_raw TEXT, reason_code TEXT,
                   duplicate_of TEXT, fixed_by TEXT);
CREATE TABLE roster(row_no INTEGER, roster_date TEXT, hub_raw TEXT, hub_id TEXT, shipper_raw TEXT,
                    shipper_id TEXT, shift_raw TEXT, fte REAL, excluded_by TEXT);
CREATE TABLE forecast(forecast_date TEXT, hub_id TEXT, parcels INTEGER, raw TEXT, usual INTEGER, flagged_by TEXT);
CREATE TABLE cleaning_log(rule TEXT PRIMARY KEY, source TEXT, rows INTEGER, description TEXT, examples TEXT);
CREATE TABLE unrecognised(rule TEXT, source TEXT, field TEXT, value TEXT, rows INTEGER);
CREATE TABLE alerts(kind TEXT, subject TEXT, day TEXT, value REAL, usual REAL);
CREATE INDEX scans_date ON scans(scan_date, hub_id);
"""


def fold(text: str) -> str:
    """Lowercase, accent-free, single-spaced: 'Khách KHÔNG nghe máy' -> 'khach khong nghe may'."""
    text = unicodedata.normalize("NFKD", (text or "").replace("đ", "d").replace("Đ", "D"))
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", text.lower()).strip()


def hub_id(text: str) -> Optional[str]:
    """'Q7', 'hub q7', 'Quận 7', 'Binh Thanh (HUB-BT)' -> hub ID; None if no hub, or more than one, is named.
    Whole names only: 'HUB-BTA' or 'Thu Duc 2' may be another hub, so it is not guessed."""
    words = " ".join(re.findall(r"[a-z0-9]+", fold(text)))
    named = {HUB_ALIASES[name.replace(" ", "")] for name in HUB_WORDS.findall(words)}
    return named.pop() if len(named) == 1 else None


def shipper_id(text: str) -> Optional[str]:
    m = re.search(r"\d+", text or "")
    return f"SP{int(m.group()):04d}" if m else None


def reason_code(text: str) -> str:
    t = fold(text)
    if not t:
        return "not_recorded"
    for code, words in REASON_RULES:
        if any(re.search(r"\b" + re.escape(w), t) for w in words):
            return code
    return "unclassified"


def halves(shift: str) -> frozenset:
    """The half days a shift covers; empty when no shift is given, or none we know."""
    return SHIFT_WORDS.get(re.sub(r"[^a-z]", "", fold(shift)), frozenset())


def known_hub(code: str, where: str) -> str:
    if code not in HUB_NAMES:  # systems send codes, not typed names: a new one is a new hub, not a typo
        raise ValueError(f"{where}: hub {code!r} is not in the hub list")
    return code


def iso_day(text: str, where: str) -> str:
    try:
        return dt.date.fromisoformat(text.strip()).isoformat()
    except ValueError:  # in any other format, every comparison with this date would be wrong without a sign
        raise ValueError(f"{where}: {text!r} is not a date written YYYY-MM-DD")


def parse_scan_time(text: str) -> tuple:
    text = text.strip()
    if re.match(r"\d{2}/\d{2}/\d{4} ", text):  # day-first: 05/12 is 5 Dec, not 12 May
        return dt.datetime.strptime(text, "%d/%m/%Y %H:%M"), "T1"
    at = dt.datetime.fromisoformat(text)
    return at.astimezone(VIETNAM).replace(tzinfo=None) if at.tzinfo else at, None


def read_csv(name: str, raw: Path) -> list:
    with open(raw / name, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:  # a cut-off export: stop, or the tools would answer from nothing
        raise ValueError(f"{name} has no rows")
    for i, r in enumerate(rows, start=2):
        if None in r or None in r.values():  # too many or too few cells, such as a file cut off in its last line
            raise ValueError(f"{name} row {i} does not have {len(rows[0])} columns")
    return rows


def odd(value: float, usual: float) -> bool:
    """Ordinary days stay between 0.7 and 1.3 times the average, so this stays quiet until something is wrong."""
    return not usual / 2 <= value <= usual * 2


def find_alerts(db: sqlite3.Connection, last: str, usual: dict) -> list:
    """The newest day of scans against the days before it: a hub's upload missing or doubled, or a problem
    suddenly in more of the rows, which means the app or the export has changed.
    shortcut: needs whole days and treats every day alike, compare the same weekday once hubs close on some days."""
    found = []
    for hub, normal in usual.items():
        n = db.execute("SELECT COUNT(*) FROM scans WHERE duplicate_of IS NULL AND hub_id = ? AND scan_date = ?",
                       (hub, last)).fetchone()[0]
        if odd(n, normal):
            found.append(("scans", hub, last, n, round(normal)))
    for rule in [r for r, (source, _) in RULES.items() if source == "scans"]:
        rows, today, share = db.execute(
            """SELECT SUM(hit AND scan_date = :last), 100.0 * SUM(hit AND scan_date = :last) / SUM(scan_date = :last),
                      100.0 * SUM(hit AND scan_date < :last) / SUM(scan_date < :last)
               FROM (SELECT scan_date, ',' || COALESCE(fixed_by, '') || ',' LIKE '%,' || :rule || ',%' AS hit FROM scans)""",
            {"last": last, "rule": rule}).fetchone()
        if rows >= 20 and today > 2 * share:
            found.append(("share", rule, last, round(today, 1), round(share, 1)))
    return found


def build(db_path: Path = DB_PATH, raw: Path = RAW) -> list:
    """Rebuild the database from the raw exports. Returns the cleaning log rows.

    An export that cannot be read stops the build and leaves the last good database in place."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    new = db_path.with_name(f"{db_path.name}.{os.getpid()}")
    db = sqlite3.connect(new)
    try:
        log = load(db, raw)
        db.close()
        new.replace(db_path)
    finally:
        db.close()
        new.unlink(missing_ok=True)
    return log


def load(db: sqlite3.Connection, raw: Path) -> list:
    db.executescript(SCHEMA)
    hits = defaultdict(list)  # rule -> example strings (first few kept)
    unrecognised = Counter()  # (rule, source, field, value) -> rows, for a person to add to the word lists above

    def hit(rule: str, example: str) -> None:
        hits[rule].append(example)

    db.executemany("INSERT INTO hubs VALUES (?, ?)", [(r["hub_id"], r["hub_name"]) for r in read_csv("hubs.csv", raw)])

    hr = read_csv("shippers_hr.csv", raw)
    for r in hr:
        where = f"shippers_hr.csv {r['shipper_id']}"
        known_hub(r["home_hub"], where)
        for date in ("start_date", "end_date"):
            r[date] = iso_day(r[date], where) if r[date].strip() else ""
        hit("P1", r["shipper_id"])
        if not r["start_date"]:
            hit("M3", r["shipper_id"])
    db.executemany("INSERT INTO shippers VALUES (?, ?, ?, ?, ?)",
                   [(r["shipper_id"], r["home_hub"], r["start_date"] or None, r["end_date"] or None, r["contract"])
                    for r in hr])
    hr_end = {r["shipper_id"]: r["end_date"] or None for r in hr}

    # ---- scans --------------------------------------------------------------
    scans = []
    for r in read_csv("scans.csv", raw):
        known_hub(r["hub_id"], f"scans.csv {r['scan_id']}")
        at, t_rule = parse_scan_time(r["scanned_at"])
        status = STATUS_WORDS.get(fold(r["status"]), "UNKNOWN")
        fixed = [t_rule] if t_rule else []
        if t_rule:
            hit("T1", f"{r['scan_id']}: '{r['scanned_at']}' -> {at.isoformat()}")
        if r["status"] != status:
            rule = "S2" if status == "UNKNOWN" else "S1"
            fixed.append(rule)
            hit(rule, f"{r['scan_id']}: '{r['status']}'")
            if rule == "S2":
                unrecognised[rule, "scans", "status", r["status"]] += 1
        code = None
        if status == "FAILED":
            code = reason_code(r["reason_text"])
            rule = {"not_recorded": "R2", "unclassified": "R3"}.get(code, "R1")
            fixed.append(rule)
            hit(rule, f"'{r['reason_text']}' -> {code}")
            if rule == "R3":
                unrecognised[rule, "scans", "reason_text", r["reason_text"]] += 1
        scans.append([r["scan_id"], r["parcel_id"], r["shipper_id"], r["hub_id"], at, status,
                      r["reason_text"], code, None, fixed])
    scans.sort(key=lambda s: (s[1], s[2], s[5], s[4]))
    kept = None
    for s in scans:
        if kept and s[1:3] == kept[1:3] and s[5] == kept[5] and (s[4] - kept[4]).total_seconds() <= DEDUP_WINDOW_S:
            s[8] = kept[0]
            s[9].append("D1")
            hit("D1", f"{s[0]} duplicates {kept[0]} (parcel {s[1]})")
        else:
            kept = s
    db.executemany("INSERT INTO scans VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                   [(s[0], s[1], s[2], s[3], s[4].isoformat(), s[4].date().isoformat(), s[5], s[6], s[7], s[8],
                     ",".join(s[9]) or None) for s in scans])

    # ---- roster -------------------------------------------------------------
    seen, roster = {}, []  # seen: (day, shipper) -> the half days already counted
    sheet = enumerate(read_csv("roster_sheet.csv", raw), start=2)  # row 1 is the header
    for i, r in sorted(sheet, key=lambda row: not halves(row[1]["shift"])):  # of two rows for one shipper, the one with a shift counts
        day = dt.datetime.strptime(r["date"].strip(), "%d/%m/%Y").date().isoformat()
        hub, sid, shift = hub_id(r["hub"]), shipper_id(r["shipper"]), halves(r["shift"])
        new = shift - seen.get((day, sid), frozenset())  # a morning row and an afternoon row make one full day
        fte = len(new or shift) / 2 if shift else None
        if r["hub"] != hub:
            hit("H1", f"row {i}: '{r['hub']}' -> {hub}")
        if r["shipper"] != sid:
            hit("I1", f"row {i}: '{r['shipper']}' -> {sid}")
        excluded = None
        if (day, sid) in seen and not new:
            excluded = "U1"
        elif sid not in hr_end:
            excluded = "C2"
        elif hr_end[sid] and hr_end[sid] <= day:
            excluded = "C1"
        elif hub is None:
            excluded = "H1"
        if not excluded:  # a row left out for another reason must not hide a good one
            seen[day, sid] = seen.get((day, sid), frozenset()) | shift
        if hub is None:
            unrecognised["H1", "roster_sheet", "hub", r["hub"]] += 1
        if excluded == "C2":
            unrecognised["C2", "roster_sheet", "shipper", r["shipper"]] += 1
        if fte is None and r["shift"].strip():
            unrecognised["M1", "roster_sheet", "shift", r["shift"]] += 1
        if excluded:
            hit(excluded, f"row {i}: {day} {r['hub']} {r['shipper']!r}")
        elif fte is None:
            hit("M1", f"row {i}: {day} {hub} {sid}, shift '{r['shift']}'")
        roster.append((i, day, r["hub"], hub, r["shipper"], sid, r["shift"], fte, excluded))
    db.executemany("INSERT INTO roster VALUES (?,?,?,?,?,?,?,?,?)", sorted(roster))

    # ---- forecast -----------------------------------------------------------
    last = db.execute("SELECT MAX(scan_date) FROM scans").fetchone()[0]
    earlier = db.execute("SELECT COUNT(DISTINCT scan_date) FROM scans WHERE scan_date < ?", (last,)).fetchone()[0]
    usual = {} if earlier < 7 else {hub: n / earlier for hub, n in db.execute(  # under a week is no baseline
        "SELECT hub_id, COUNT(*) FROM scans WHERE duplicate_of IS NULL AND scan_date < ? GROUP BY hub_id", (last,))}
    have = set()
    for r in read_csv("forecast.csv", raw):
        raw_val = r["forecast_parcels"].strip()
        if not raw_val:  # a blank cell is a missing forecast (M2, below)
            continue
        where = f"forecast.csv {r['forecast_date']} {r['hub_id']}"
        key = (iso_day(r["forecast_date"], where), known_hub(r["hub_id"], where))
        if key in have:
            raise ValueError(f"{where}: two forecasts for one hub and day")
        if not re.fullmatch(r"(\d+|\d{1,3}(,\d{3})+)(\.0{1,2})?", raw_val):  # '1.085' may be 1,085 or about 1
            raise ValueError(f"{where}: cannot tell what number {raw_val!r} is")
        parcels = int(float(raw_val.replace(",", "")))
        if raw_val != str(parcels):
            hit("N1", f"{r['forecast_date']} {r['hub_id']}: '{raw_val}' -> {parcels}")
        normal = usual.get(r["hub_id"])
        flag = "N2" if normal and odd(parcels, normal) else None
        if flag:
            hit(flag, f"{r['forecast_date']} {r['hub_id']}: {parcels}, usually {normal:.0f} a day")
        db.execute("INSERT INTO forecast VALUES (?,?,?,?,?,?)",
                   (*key, parcels, raw_val, normal and round(normal), flag))
        have.add(key)
    for day in sorted({row[1] for row in roster}):
        for hub in HUB_NAMES:
            if (day, hub) not in have:
                hit("M2", f"{day} {hub}: no forecast row")

    log = [(rule, src, len(hits[rule]), desc, json.dumps(hits[rule][:3], ensure_ascii=False))
           for rule, (src, desc) in RULES.items()]
    db.executemany("INSERT INTO cleaning_log VALUES (?,?,?,?,?)", log)
    db.executemany("INSERT INTO unrecognised VALUES (?,?,?,?,?)", [(*key, n) for key, n in unrecognised.most_common()])
    if usual:
        db.executemany("INSERT INTO alerts VALUES (?,?,?,?,?)", find_alerts(db, last, usual))
    db.commit()
    return log


def changed(path: Path) -> float:
    """When a file was last written, or put in its place: an older file copied over it keeps its old write time."""
    s = path.stat()
    return max(s.st_mtime, s.st_ctime)


def connect(db_path: Path = DB_PATH) -> sqlite3.Connection:
    """The cleaned database, built again first when an export or a rule has changed since the last build."""
    if not db_path.exists():
        build(db_path, RAW)
    elif db_path == DB_PATH and max(map(changed, [*RAW.glob("*.csv"), Path(__file__)])) > db_path.stat().st_mtime:
        try:
            build(db_path, RAW)
        except UNREADABLE as e:
            logging.getLogger("hubops").error("kept the last good database, an export could not be read: %s: %s", type(e).__name__, e)
    db = sqlite3.connect(f"{db_path.resolve().as_uri()}?mode=ro", uri=True)  # SQLite itself refuses any write
    db.row_factory = sqlite3.Row
    return db


if __name__ == "__main__":
    try:
        log = build()
    except UNREADABLE as e:
        raise SystemExit(f"Stopped, an export could not be read: {type(e).__name__}: {e}\n"
                         "The last good database was not touched, so the agent still answers from it.")
    for rule, src, n, desc, examples in log:
        print(f"{rule:3} {src:13} {n:6}  {desc}")
        for e in json.loads(examples)[:2]:
            print(f"{'':25}e.g. {e}")
    with connect() as db:
        print("\nValues no rule recognises (decide what they mean, then add them to the word lists in hubops/clean.py):")
        for r in db.execute("SELECT * FROM unrecognised"):
            print(f"  {r['rows']:6}  {r['source']}.{r['field']}: {r['value']!r}  ({r['rule']})")
        print("\nUnusual compared with the days before:")
        for r in db.execute("SELECT * FROM alerts"):
            print(f"  {r['day']} {r['subject']}: " + (f"{r['value']:.0f} scans, usually {r['usual']:.0f}" if r["kind"] == "scans"
                                                      else f"{r['value']}% of the rows, usually {r['usual']}%"))
        for r in db.execute("SELECT * FROM forecast WHERE flagged_by = 'N2'"):
            print(f"  {r['forecast_date']} {r['hub_id']}: forecast {r['parcels']}, usually {r['usual']}")
        if not db.execute("SELECT (SELECT COUNT(*) FROM alerts) + (SELECT COUNT(flagged_by) FROM forecast)").fetchone()[0]:
            print("  nothing")
    print(f"\nwrote {DB_PATH.relative_to(ROOT)}")
