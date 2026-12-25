"""Generate the synthetic raw exports for the demo. Everything here is fictional.

The generator plays "the real world": it first builds the true events (scans,
staff, roster, forecast), writes an answer key from them, then damages the copy
it writes to data/raw/ the way real exports get damaged:

  scans.csv         re-uploaded duplicate scans, two date formats, mixed-case
                    status, free-text failure reasons in three styles
  roster_sheet.csv  hand-typed hub names and shipper IDs, blank shifts,
                    people HR says have left, IDs HR has never seen
  forecast.csv      a missing forecast, a number exported as text
  shippers_hr.csv   missing start dates

The answer key (data/answer_key.json) is used only by the tests, to check that
the cleaning and the tools recover the truth. The agent never reads it.

Run:  python3 data/generate.py      (seeded: same output every time)
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import math
import random
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
SEED = 20261221
TODAY = dt.date(2026, 12, 21)  # a Monday: review last week, plan tomorrow
TOMORROW = TODAY + dt.timedelta(1)
SCAN_DAYS = [dt.date(2026, 11, 23) + dt.timedelta(d) for d in range(28)]  # Mon 23 Nov .. Sun 20 Dec
ROSTER_DAYS = [TODAY + dt.timedelta(d) for d in range(3)]
PARCELS_PER_SHIPPER, BUFFER = 40, 0.10  # the handbook's staffing standard

HUBS = {  # id: (name, how people write it in the roster sheet)
    "HUB-Q7": ("District 7", ["Q7", "HUB-Q7", "hub q7", "Quận 7", "District 7"]),
    "HUB-TD": ("Thu Duc", ["TD", "HUB-TD", "Thủ Đức", "thu duc"]),
    "HUB-BT": ("Binh Thanh", ["BT", "HUB-BT", "Bình Thạnh", "binh thanh"]),
    "HUB-GV": ("Go Vap", ["GV", "HUB-GV", "Gò Vấp", "go vap"]),
}
BASE_FAIL = {"HUB-Q7": 0.09, "HUB-TD": 0.11, "HUB-BT": 0.10, "HUB-GV": 0.12}
# Thu Duc is losing new shippers fast, runs short, and runs out of time on routes.
TD_FAIL_BUMP = {dt.date(2026, 12, 7): 0.04, dt.date(2026, 12, 14): 0.08}  # by week start
TD_LOAD = {dt.date(2026, 12, 7): 38, dt.date(2026, 12, 14): 44}  # its parcels per shipper a day: the standard is 40
HIRES_PER_MONTH = 5
EARLY_LEAVERS = {  # of each month's 5 hires, how many leave within 30 days (Jun..Dec)
    "HUB-Q7": [1, 0, 1, 1, 0, 1, 1],
    "HUB-TD": [1, 1, 2, 2, 3, 3, 3],
    "HUB-BT": [0, 1, 1, 0, 1, 1, 1],
    "HUB-GV": [1, 1, 0, 1, 1, 1, 1],
}
REASON_WEIGHTS = {
    "customer_unreachable": 36, "rescheduled": 22, "wrong_address": 14, "refused": 9,
    "cod_not_ready": 6, "out_of_time": 5, "weather": 1, "not_recorded": 5, "unclassified": 2,
}
REASON_TEXT = {  # what shippers actually type (Vietnamese, unaccented Vietnamese, English)
    "customer_unreachable": ["KH không nghe máy", "kh ko nghe may", "Khách không bắt máy", "goi ko duoc",
                             "thuê bao", "no answer", "Customer not reachable"],
    "rescheduled": ["Khách hẹn giao lại", "hen giao lai", "KH đi vắng", "khach di vang",
                    "customer asked to reschedule", "not home"],
    "wrong_address": ["Sai địa chỉ", "sai dia chi", "ko tim thay nha", "wrong address", "address not found",
                      "SĐT/địa chỉ sai"],
    "refused": ["Khách từ chối nhận", "KH bom hàng", "tu choi nhan", "refused"],
    "cod_not_ready": ["Khách không đủ tiền COD", "ko du tien", "no cash for COD"],
    "out_of_time": ["Hết giờ, không kịp giao", "ko kip giao", "het gio", "quá tải đơn", "ran out of time"],
    "weather": ["Mưa lớn", "mua ngap", "flooding"],
    "unclassified": ["xem ghi chú", "khác", "...", "??", "lỗi app"],
    "not_recorded": [""],
}
FAMILY = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ"]
MIDDLE = ["Văn", "Thị", "Minh", "Hoàng", "Quốc", "Thanh", "Ngọc", "Đức"]
GIVEN = ["An", "Bình", "Cường", "Dũng", "Hải", "Hùng", "Khoa", "Long", "Nam", "Phúc", "Quân", "Sơn",
         "Tài", "Thắng", "Trung", "Tuấn", "Vinh", "Hiếu", "Lộc", "Tín"]

rng = random.Random(SEED)


def week_start(d: dt.date) -> dt.date:
    return d - dt.timedelta(d.weekday())


def is_active(s: dict, day: dt.date) -> bool:
    return s["start"] <= day and (s["end"] is None or s["end"] > day)


def staffing_status(forecast: int, fte: float) -> tuple:
    required = math.ceil(forecast / PARCELS_PER_SHIPPER)
    target = math.ceil(round(required * (1 + BUFFER), 6))  # 50 * 1.1 is 55.00000000000001
    status = "short" if fte < required else "tight" if fte < target else "ok"
    return required, target, status


def make_shippers() -> list:
    shippers = []

    def add(hub, start, end):
        shippers.append({"id": f"SP{len(shippers) + 1:04d}", "hub": hub, "start": start, "end": end,
                         "name": f"{rng.choice(FAMILY)} {rng.choice(MIDDLE)} {rng.choice(GIVEN)}",
                         "contract": "part_time" if rng.random() < 0.2 else "full_time"})

    for hub in HUBS:
        for _ in range(6):  # seasoned shippers, hired before the cohorts we analyse
            add(hub, dt.date(2024, 1, 1) + dt.timedelta(rng.randint(0, 500)), None)
        for month in range(6, 13):
            quitters = set(rng.sample(range(HIRES_PER_MONTH), EARLY_LEAVERS[hub][month - 6]))
            for i in range(HIRES_PER_MONTH):
                last_day = TODAY.day if month == 12 else 28
                start = dt.date(2026, month, rng.randint(1, last_day))
                if i in quitters:
                    end = start + dt.timedelta(rng.randint(3, 29))
                elif rng.random() < 0.30:
                    end = start + dt.timedelta(rng.randint(35, 150))
                else:
                    end = None
                add(hub, start, end if end and end <= TODAY else None)  # future exits are unknown today
    return shippers


def make_scans(shippers: list) -> list:
    scans, carry, parcel_no = [], defaultdict(list), 0
    for day in SCAN_DAYS:
        bump_td = TD_FAIL_BUMP.get(week_start(day), 0.0)
        for hub in HUBS:
            todays_carry, carry[hub] = carry[hub], []
            for s in shippers:
                if s["hub"] != hub or not is_active(s, day) or rng.random() > 0.86:
                    continue
                for _ in range(rng.randint(26, 40)):
                    if todays_carry:
                        parcel = todays_carry.pop()
                    else:
                        parcel_no += 1
                        parcel = f"VN{260000000 + parcel_no}"
                    base, bump = BASE_FAIL[hub], bump_td if hub == "HUB-TD" else 0.0
                    failed = rng.random() < base + bump
                    reason = ""
                    if failed:
                        if rng.random() < bump / (base + bump):
                            reason = "out_of_time"
                        else:
                            reason = rng.choices(list(REASON_WEIGHTS), list(REASON_WEIGHTS.values()))[0]
                        if rng.random() < 0.30:
                            carry[hub].append(parcel)  # re-attempted tomorrow: a real second attempt
                    at = dt.datetime.combine(day, dt.time(8)) + dt.timedelta(seconds=rng.randint(0, 11 * 3600))
                    scans.append({"parcel": parcel, "shipper": s["id"], "hub": hub, "at": at,
                                  "status": "FAILED" if failed else "DELIVERED", "reason": reason})
    scans.sort(key=lambda r: r["at"])
    return scans


def overload_thu_duc(scans: list, shippers: list, old_app: set) -> None:
    """In its two bad weeks Thu Duc has fewer shippers out: the newest hires carry no route, and the others take their
    parcels. Only who scanned changes; a parcel stays with a phone on the same app version, so its row looks the same."""
    start = {s["id"]: s["start"] for s in shippers}
    days = defaultdict(list)
    for r in scans:
        if r["hub"] == "HUB-TD" and week_start(r["at"].date()) in TD_LOAD:
            days[r["at"].date()].append(r)
    for day, rows in days.items():
        crew = sorted({r["shipper"] for r in rows}, key=lambda sid: (start[sid], sid))
        crew = crew[:round(len(rows) / TD_LOAD[week_start(day)])]
        carried = Counter(r["shipper"] for r in rows if r["shipper"] in crew)
        for r in rows:
            if r["shipper"] not in crew:
                r["shipper"] = min((s for s in crew if (s in old_app) == (r["shipper"] in old_app)), key=lambda s: (carried[s], s))
                carried[r["shipper"]] += 1


def failed_summary(scans: list, start: dt.date, end: dt.date) -> dict:
    rows = [r for r in scans if start <= r["at"].date() <= end]
    by_hub = {}
    for hub in HUBS:
        h = [r for r in rows if r["hub"] == hub]
        f = sum(r["status"] == "FAILED" for r in h)
        by_hub[hub] = {"attempts": len(h), "failed": f, "rate_pct": round(100 * f / len(h), 1)}
    failed = sum(r["status"] == "FAILED" for r in rows)
    return {"start": start.isoformat(), "end": end.isoformat(), "attempts": len(rows), "failed": failed,
            "rate_pct": round(100 * failed / len(rows), 1), "by_hub": by_hub,
            "reasons": dict(Counter(r["reason"] for r in rows if r["status"] == "FAILED").most_common())}


def write_csv(name: str, header: list, rows: list) -> None:
    with open(RAW / name, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


def main() -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    key = {"today": TODAY.isoformat(), "generated_by": "data/generate.py", "seed": SEED}

    # ---- HR master ---------------------------------------------------------
    shippers = make_shippers()
    no_start = rng.sample(shippers, 4)  # HR records with the start date never filled in
    for s in no_start:
        s["start_raw"] = ""
    write_csv("hubs.csv", ["hub_id", "hub_name"], [[h, n] for h, (n, _) in HUBS.items()])
    write_csv("shippers_hr.csv", ["shipper_id", "full_name", "home_hub", "start_date", "end_date", "contract"],
              [[s["id"], s["name"], s["hub"], s.get("start_raw", s["start"].isoformat()),
                s["end"].isoformat() if s["end"] else "", s["contract"]] for s in shippers])

    measurable_until = TODAY - dt.timedelta(30)
    cohorts = defaultdict(lambda: {"hired": 0, "left_within_30d": 0})
    by_hub_recent = defaultdict(lambda: {"hired": 0, "left_within_30d": 0})
    for s in shippers:
        if s in no_start or s["start"] < dt.date(2026, 6, 1) or s["start"] > measurable_until:
            continue
        left = s["end"] is not None and (s["end"] - s["start"]).days < 30
        c = cohorts[s["start"].strftime("%Y-%m")]
        c["hired"] += 1
        c["left_within_30d"] += left
        if s["start"] >= dt.date(2026, 9, 1):
            by_hub_recent[s["hub"]]["hired"] += 1
            by_hub_recent[s["hub"]]["left_within_30d"] += left
    key["attrition"] = {"measurable_until": measurable_until.isoformat(), "cohorts": dict(sorted(cohorts.items())),
                        "by_hub_since_2026_09": dict(by_hub_recent), "missing_start_date": len(no_start),
                        "not_yet_measurable": sum(1 for s in shippers if s not in no_start
                                                  and s["start"] > measurable_until)}

    # ---- Delivery scans ----------------------------------------------------
    scans = make_scans(shippers)
    last_mon = week_start(TODAY) - dt.timedelta(7)
    key["failed_deliveries"] = {
        "last_week": failed_summary(scans, last_mon, last_mon + dt.timedelta(6)),
        "week_before": failed_summary(scans, last_mon - dt.timedelta(7), last_mon - dt.timedelta(1)),
        "last_4_weeks": failed_summary(scans, SCAN_DAYS[0], SCAN_DAYS[-1]),
    }
    old_app = set(rng.sample([s["id"] for s in shippers], len(shippers) // 5))
    overload_thu_duc(scans, shippers, old_app)
    rows, dups = [], 0
    for r in scans:
        copies = 1
        if r["status"] == "FAILED":  # the failed-delivery photo upload times out, the app re-sends
            copies += (rng.random() < 0.10) + (rng.random() < 0.02)
        elif rng.random() < 0.005:
            copies += 1
        for i in range(copies):
            at = r["at"] + dt.timedelta(seconds=0 if i == 0 else rng.randint(5, 240))
            stamp = at.strftime("%d/%m/%Y %H:%M") if r["shipper"] in old_app else at.strftime("%Y-%m-%dT%H:%M:%S")
            status = rng.choices([r["status"], r["status"].lower(),
                                  "Fail" if r["status"] == "FAILED" else "Delivered"], [80, 10, 10])[0]
            rows.append([None, r["parcel"], r["shipper"], r["hub"], stamp, status,
                         rng.choice(REASON_TEXT[r["reason"]]) if r["status"] == "FAILED" else ""])
            dups += i > 0
    for i, row in enumerate(rows):
        row[0] = f"SC{i + 1:07d}"
    write_csv("scans.csv", ["scan_id", "parcel_id", "shipper_id", "hub_id", "scanned_at", "status", "reason_text"],
              rows)
    key["scans"] = {"true_rows": len(scans), "duplicates_injected": dups, "raw_rows": len(rows),
                    "old_app_shippers": len(old_app)}

    # ---- Roster (hub leads' shared sheet) -----------------------------------
    roster, truth_fte = [], defaultdict(lambda: defaultdict(float))
    unconfirmed = defaultdict(lambda: defaultdict(int))
    id_formats = ["SP{:04d}", "sp-{}", "{}", "SP {:04d}", " SP{:04d} "]
    shift_words = {1.0: ["full", "FULL", "Full day", "cả ngày"], "am": ["sáng", "sang", "AM", "morning"],
                   "pm": ["chiều", "chieu", "PM"]}

    def roster_row(day, hub, sid, shift_word):
        num = int(sid[2:])
        return [day.strftime("%d/%m/%Y"), rng.choice(HUBS[hub][1]), rng.choice(id_formats).format(num), shift_word, ""]

    blank_left = {"HUB-Q7": 1, "HUB-TD": 1, "HUB-GV": 1}  # tomorrow: shift left empty
    for day in ROSTER_DAYS:
        for hub in HUBS:
            for s in shippers:
                if s["hub"] != hub or not is_active(s, day) or rng.random() > 0.85:
                    continue
                kind = rng.choices([1.0, "am", "pm"], [80, 10, 10])[0]
                word = rng.choice(shift_words[kind])
                if day == TOMORROW and blank_left.get(hub):
                    blank_left[hub] -= 1
                    word = ""
                    unconfirmed[day.isoformat()][hub] += 1
                else:
                    truth_fte[day.isoformat()][hub] += 1.0 if kind == 1.0 else 0.5
                roster.append(roster_row(day, hub, s["id"], word))
    # people HR says have left, still on the sheet
    leavers = [s for s in shippers if s["end"] and TODAY - dt.timedelta(20) <= s["end"] < TODAY]
    left_rows = [roster_row(TOMORROW if i < 2 else ROSTER_DAYS[2], s["hub"], s["id"], "full")
                 for i, s in enumerate(rng.sample(leavers, 3))]
    unknown_rows = [roster_row(TOMORROW, "HUB-TD", f"SP{len(shippers) + 57:04d}", "full"),
                    roster_row(TOMORROW, "HUB-GV", f"SP{len(shippers) + 88:04d}", "sáng")]
    tomorrow_rows = [r for r in roster if r[0] == TOMORROW.strftime("%d/%m/%Y") and r[3]]
    dup_rows = [list(r) for r in rng.sample(tomorrow_rows, 2)]
    roster += left_rows + unknown_rows + dup_rows
    rng.shuffle(roster)
    roster.sort(key=lambda r: r[0][6:] + r[0][3:5] + r[0][:2])
    write_csv("roster_sheet.csv", ["date", "hub", "shipper", "shift", "note"], roster)
    key["roster_noise"] = {"left_company": len(left_rows), "unknown_id": len(unknown_rows),
                           "duplicate_rows": len(dup_rows), "blank_shift": 3}

    # ---- Forecast (from the TMS planning module) ----------------------------
    wanted = {"HUB-Q7": "ok", "HUB-TD": "short", "HUB-GV": "tight"}
    forecast, staffing = [], {}
    for day in ROSTER_DAYS:
        d = day.isoformat()
        staffing[d] = {}
        for hub in HUBS:
            fte = truth_fte[d][hub]
            if day == TOMORROW and hub == "HUB-BT":  # the forecast job failed for this hub
                staffing[d][hub] = {"forecast": None, "confirmed_fte": fte, "unconfirmed": 0, "status": "unknown"}
                continue
            f = int(fte * PARCELS_PER_SHIPPER * 0.92)
            if day == TOMORROW:
                f = {"ok": int(fte * PARCELS_PER_SHIPPER / 1.25), "short": int((fte + 6) * PARCELS_PER_SHIPPER) - 15,
                     "tight": int(math.floor(fte) * PARCELS_PER_SHIPPER) - 10}[wanted[hub]]
                while staffing_status(f, fte)[2] != wanted[hub]:
                    f -= 5
            required, target, status = staffing_status(f, fte)
            staffing[d][hub] = {"forecast": f, "confirmed_fte": fte, "unconfirmed": unconfirmed[d][hub],
                                "required": required, "target": target, "status": status}
            forecast.append([d, hub, f"{f}.0" if (day, hub) == (ROSTER_DAYS[2], "HUB-Q7") else str(f)])
    write_csv("forecast.csv", ["forecast_date", "hub_id", "forecast_parcels"], forecast)
    key["staffing"] = staffing
    key["forecast_missing"] = [[TOMORROW.isoformat(), "HUB-BT"]]

    (HERE / "answer_key.json").write_text(json.dumps(key, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(rows)} scans ({dups} duplicates), {len(shippers)} shippers, {len(roster)} roster rows")


if __name__ == "__main__":
    main()
