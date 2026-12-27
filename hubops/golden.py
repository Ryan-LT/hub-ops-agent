"""The golden dataset as the web UI shows it: each question, its right answer, and what the agent last said.

  python3 -m hubops.golden

The right answers come from the same lookups the eval scores against; the agent's answers are the saved eval results.
"""
import json
from pathlib import Path

from eval.run_eval import get

from .clean import connect
from .tools import run_tool

EVAL = Path(__file__).resolve().parents[1] / "eval"
RESULTS = {"golden": "qwen3-8b", "holdout": "qwen3-8b-holdout"}


def right(item: dict, db) -> list:
    """What the answer must contain. Two values in one entry: either is right."""
    if item.get("refuse"):
        return []
    call = item.get("expect_from", item)
    args = call["args"][0] if isinstance(call["args"], list) else call["args"]
    result, _ = run_tool(call["tool"], args, db)
    out = []
    for spec in item["expect"]:
        paths = spec.split("|")
        if spec.startswith("="):  # a word the answer must have; the others are spellings of it
            out.append({"field": None, "of": None, "values": [paths[0][1:]]})
            continue
        above, _, field = paths[0].rpartition(".")
        row = get(result, above) if above else {}
        of = row.get("month") or ("by_hub" in above and row.get("hub")) or None  # one of several: say which
        out.append({"field": f"previous_{field}" if above == "previous_period" else field, "of": of,
                    "values": [get(result, p) for p in paths]})
    return out


def golden(db) -> list:
    rows = []
    for name, file in RESULTS.items():
        for line in (EVAL / "results" / f"{file}.jsonl").read_text(encoding="utf-8").splitlines():
            saved = json.loads(line)
            item = saved["item"]
            rows.append({"id": item["id"], "set": name, "question": item["question"],
                         "kind": "refuse" if item.get("refuse") else item.get("expect_from", item)["tool"],
                         "right": right(item, db), "answer": saved["result"]["answer"], "pass": saved["score"]["pass"]})
    return rows


if __name__ == "__main__":
    with connect() as db:
        print(json.dumps(golden(db), ensure_ascii=False))
