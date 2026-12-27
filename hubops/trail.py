"""Follow one number back to the lines it came from: why Thu Duc is 7 shippers short tomorrow.

  python3 -m hubops.trail

The result and the query are the agent's own (tools.staffing_gap); the lines are read from the raw files as they are.
"""
import json

from .clean import RAW, connect
from .tools import PARCELS_PER_SHIPPER, ST_ROSTER, staffing_gap

HUB = "HUB-TD"


def trail(db) -> dict:
    result, trace = staffing_gap(db, "tomorrow", HUB)
    day, hub = trace["params"]["day"], result["hubs"][0]
    sheet = (RAW / "roster_sheet.csv").read_text(encoding="utf-8").splitlines()
    rows = db.execute("SELECT row_no, fte, excluded_by FROM roster WHERE roster_date = ? AND hub_id = ? ORDER BY row_no", (day, HUB))
    forecast = (RAW / "forecast.csv").read_text(encoding="utf-8").splitlines()
    line = next(i for i, text in enumerate(forecast, 1) if text.startswith(f"{day},{HUB},"))
    return {
        "hub": hub, "per_shipper": PARCELS_PER_SHIPPER, "exact_need": round(hub["forecast_parcels"] / PARCELS_PER_SHIPPER, 1),
        "exact_gap": hub["required_shippers"] - hub["confirmed_shippers"],
        "sql": ST_ROSTER, "params": trace["params"],
        "forecast": {"line": line, "text": forecast[line - 1]},
        "rows": [{"line": r["row_no"], "text": sheet[r["row_no"] - 1], "days": None if r["excluded_by"] else r["fte"],
                  "rule": r["excluded_by"] or ("M1" if r["fte"] is None else None)} for r in rows],
    }


if __name__ == "__main__":
    with connect() as db:
        print(json.dumps(trail(db), ensure_ascii=False))
