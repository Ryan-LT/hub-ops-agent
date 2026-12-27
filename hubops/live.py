"""Live view of one question, for the web UI (ui/): the same agent, with each step printed as it happens.

  echo '{"question": "Which hubs are short of shippers tomorrow?"}' | python3 -m hubops.live

Reads one JSON request from stdin (question, and optionally model, playbooks, history: trace ids of earlier
turns). Without a question it only loads the model. Prints one JSON event per line. The last one is "done" with the full result, plus where each number in
the answer was found; or "error" with a message a person can act on.
"""
from __future__ import annotations

import calendar
import json
import re
import sys
import time

from . import tools
from .agent import MAX_STEPS, MODEL, NUM_CTX, allowed_numbers, ask, chat_ollama, find_trace, meanings, numbers, same, why_stopped
from .clean import HUB_NAMES, RULES, fold
from .playbooks import lookups


def leaves(obj, path: str = "", about: str = ""):
    """Every (path, value, about) in a tool result: ("by_hub[1].failed_rate_pct", 18.9, "Thu Duc")."""
    if isinstance(obj, dict):
        about = next((obj[k] for k in ("hub", "month", "reason") if isinstance(obj.get(k), str)), about)
        for k, v in obj.items():
            yield from leaves(v, f"{path}.{k}" if path else k, about)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from leaves(v, f"{path}[{i}]", about)
    else:
        yield path, obj, about


def number_sources(answer: str, question: str, results: list) -> list:
    """For each number in the answer: where it is in the text, and where it was found, matched the way number_check
    matches. When it was found in several places, the best is, in order: a text with the same word around the number
    ("day-7", "2026-12-21"), an exact match over a rounded one, a figure over digits inside a text, the hub or month
    named last before the number, the first one. `call` is the index of the tool call."""
    found = [(i, path, v, about, allowed_numbers(v)) for i, r in enumerate(results) for path, v, about in leaves(r)]
    found += [("question", "", question, "", allowed_numbers(question)),
              ("instructions", "", "", "", allowed_numbers(tools.TODAY.isoformat()))]
    out = []
    for at, text in numbers(answer):
        values, before = meanings(answer, at, text), fold(answer[:at]).replace("quan 7", "district 7")

        def named(about: str) -> int:
            """Where the answer last names this hub, month or reason; a month as "October" or "tháng 10" too."""
            month = re.fullmatch(r"\d{4}-(\d\d)", about)
            names = [about, *((calendar.month_name[int(month[1])], f"thang {int(month[1])}") if month else ())]
            return max(before.rfind(fold(name)) for name in names)
        word = re.search(r"[\w-]*$", answer[:at])[0] + text + re.match(r"[\w-]*", answer[at + len(text):])[0]

        def rank(place: tuple) -> tuple:
            call, _, v, about, nums = place
            return (not (word != text and isinstance(v, str) and word in v), not values & nums, not isinstance(call, int),
                    isinstance(v, str), -named(about) if about else 1)

        matches = [p for p in found if any(same(v, a) for v in values for a in p[4])]
        best = min(matches, key=rank, default=(None, None))
        out.append({"text": text, "at": at, "call": best[0], "path": best[1]})
    return out


def main(stdin=sys.stdin, out=sys.stdout, chat=chat_ollama) -> None:
    t0 = time.time()

    def emit(kind: str, **data) -> None:
        if kind == "start":
            data["limits"] = {"steps": MAX_STEPS, "context": NUM_CTX}
        if kind == "step_start" and data.get("tool") == "run_playbook":  # so the view can show each lookup it makes
            data["visits"] = [{**c, "hub": HUB_NAMES[c["hub"]]} if "hub" in c else c
                              for c in lookups(data["args"].get("name"), data["args"].get("hub"))]
        for rule in data.get("step", {}).get("trace", {}).get("rules", []):  # say what each cleaning rule does
            data.setdefault("rule_notes", {})[rule] = RULES[rule][1]
        out.write(json.dumps({"kind": kind, "t": round(time.time() - t0, 3), **data}, ensure_ascii=False) + "\n")
        out.flush()

    def live_chat(messages: list, schemas: list, model: str) -> dict:
        emit("prompt", messages=[{"role": m["role"], "tool": m.get("tool_name"), "content": m.get("content") or
                                  json.dumps(m.get("tool_calls"), ensure_ascii=False)} for m in messages],
             tools=[s["function"]["name"] for s in schemas])
        return chat(messages, schemas, model, on_token=lambda text: emit("token", text=text))

    model = MODEL
    try:
        req = json.loads(stdin.read())
        history = [t for t in (find_trace(i) for i in req.get("history", [])[-3:]) if t]
        model = req.get("model") or MODEL
        if "question" not in req:
            chat([], [], model, on_token=str)  # no messages: the server only loads the model, with the options a question will use
            return emit("ready")
        res = ask(req["question"], model=model, chat=live_chat, history=history,
                  playbooks=req.get("playbooks", True), on_event=emit)
        results = [c["result"] for c in res["tool_calls"]]
        earlier = [c["result"] for h in history for c in h["tool_calls"]]
        emit("done", result={k: v for k, v in res.items() if k != "steps"},
             sources=[] if res["blocked"] else number_sources(res["answer"], res["question"], results + earlier))
    except Exception as e:  # the page must always hear how the run ended
        emit("error", message=why_stopped(e, model))


if __name__ == "__main__":
    main()
