"""The agent loop: the model picks tools, code runs them, the model writes the answer.

No framework on purpose: the whole loop is on one screen, so every step can be
shown, tested and swapped (the model client is one function).

Before the loop, the model picks an expert playbook if one fits the question
(DANA's program search, cut down). Code runs the playbook; the loop then sees
only the four basic tools. Without a fitting playbook the model plans alone.
Choosing in a separate step keeps the playbook from distracting the model on
questions that need one tool (run 5 measured that cost).

Guardrails, in order:
  1. tools are fixed, read-only queries; bad arguments come back as an error the model can fix
  2. at most MAX_STEPS turns per question; an answer given before any tool call is
     sent back once (the number check cannot catch made-up words, only made-up
     numbers): if a handbook section fits the question, code opens it for the
     model, else the model is reminded to use a tool
  3. number check: every number in the answer must appear in a tool result (whole numbers up to 5,
     such as "top 3", are skipped); a failing answer gets one rewrite, and is blocked if it still fails

Every question leaves a trace (one JSON line in traces/): each model call with
its latency and token counts, each tool call with its arguments, result, SQL
and cleaning rules, the number check, and the prompt version.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import logging
import os
import re
import time
import unicodedata
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Callable, Optional, Sequence

from . import tools
from .clean import ROOT, connect, hub_id
from .playbooks import PLAYBOOKS

MODEL = os.environ.get("HUBOPS_MODEL", "qwen3:8b")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
TRACE_DIR = Path(os.environ.get("HUBOPS_TRACE_DIR", ROOT / "traces"))
FEEDBACK_FILE = Path(os.environ.get("HUBOPS_FEEDBACK", ROOT / "feedback" / "feedback.jsonl"))
TEMPERATURE = float(os.environ.get("HUBOPS_TEMPERATURE", "0"))  # 0: repeatable runs; the eval can raise it
MAX_STEPS = 6
NUM_CTX = 8192  # tokens the model can hold at once
LIVE_BATCH = 64  # tokens read at a time in the live view: the page draws with the same graphics card, and long turns make it stutter
log = logging.getLogger("hubops")
log.addHandler(logging.NullHandler())  # the app (ask.py) decides where logs go

SYSTEM = """You are Hub Ops Assistant for the operations team of a last-mile delivery company in Ho Chi Minh City.
Today is {today} ({weekday}). Hubs: District 7, Thu Duc, Binh Thanh, Go Vap.

Rules:
1. For any question about deliveries, staffing, shippers or company rules, call a tool first. Never answer from memory.
   Company rules and standards (parcels per shipper, targets, escalation, onboarding) are in read_handbook.
2. Use only numbers that appear in the tool results, exactly as written there. Never calculate, estimate or round.
3. If the tools cannot answer (no data for that period, a missing forecast, or a question outside these tools),
   start your answer with "I can't answer that from the data:" and say why in one sentence. Do not guess.
   Answer the parts you can, if any. Never swap in a different question: past figures are not a forecast.
4. Mention a data note from a tool when it changes the answer, such as a hub with no forecast.
5. Answer in the language of the question. Lead with the answer in one sentence, then at most 4 short bullets."""

FIND = """Match the question to one of these expert playbooks, or to none.
{playbooks}

Choose a playbook only when the question asks WHY a hub's results changed, what is WRONG at a hub,
or which hub needs attention FIRST. Everything else is "none": one figure, how much something changed,
which hub is highest or lowest on one measure, a rule, a definition, a forecast.
Examples:
- "Why is District 7 doing worse than last month?" -> diagnose_hub, District 7
- "Anything at Binh Thanh I should worry about?" -> diagnose_hub, Binh Thanh
- "Where should I start this week?" -> monday_review
- "By how much did District 7's rate move?" -> none
- "Which hub has the lowest rate?" -> none
- "Is Binh Thanh short of shippers tomorrow?" -> none
Hubs: District 7, Thu Duc, Binh Thanh, Go Vap.
Reply with JSON only: {{"playbook": "<name or none>", "hub": "<hub name, or null>"}}"""

SECTION = """Match the question to the section of the company handbook that answers it, or to none.
- staffing: how many parcels one shipper handles a day, how many shippers a hub needs, the buffer for no-shows
- escalation: what a hub must do when it is short of shippers, and by what time
- failed_deliveries: what counts as a failed delivery, and the target
- reason_codes: what each failure reason means
- onboarding: how new shippers are trained and followed up

The handbook holds rules and definitions, never figures about the past or the future. Choose "none" for a result,
a forecast, pay, customers, named people, or anything not listed above.
Reply with JSON only: {"section": "<name or none>"}"""
BASIC_TOOLS = [s for s in tools.TOOL_SCHEMAS if s["function"]["name"] != "run_playbook"]  # code runs playbooks

# rule 5 alone is not enough: qwen3:8b sometimes answered a Vietnamese question in English
IN_VIETNAMESE = '\n(Answer in Vietnamese. If the tools cannot answer, start with "Tôi không trả lời được từ dữ liệu:".)'
VIETNAMESE = re.compile("[ăđơư\u1ea0-\u1ef9]", re.I)  # letters only Vietnamese uses
NO_ANSWER = re.compile(r"[^.:\n]*?(?:(?:can['’]?t|cannot|could not|unable to) (?:answer|give|finish|say|provide)|there is no |"
                       r"không trả lời được|không thể trả lời|không có (?:dữ liệu|thông tin|dự báo)|chưa có (?:dữ liệu|thông tin|dự báo))", re.I)

NUMBER = re.compile(r"\b(?:district|quận|quan|q)[ .]?7\b|(\d+(?:[.,]\d+)*)", re.I)


def numbers(text: str) -> list:
    """Every figure in a text, as (position, how it is written). The 7 in "District 7" is a name, not a figure."""
    return [(m.start(1), m.group(1)) for m in NUMBER.finditer(text) if m.group(1)]


def chat_ollama(messages: list, tool_schemas: list, model: str, on_token: Optional[Callable] = None) -> dict:
    """One model call; returns Ollama's response ({"message": ..., token counts}).
    With on_token, each piece of text is also passed on as it is written (the UI shows it live).
    Swap this function to use vLLM or any OpenAI-compatible server instead."""
    body = {"model": model, "messages": messages, "tools": tool_schemas, "stream": bool(on_token), "think": False,
            "options": {"temperature": TEMPERATURE, "num_ctx": NUM_CTX}}  # explicit: past its default Ollama truncates without an error
    if on_token:
        body["options"]["num_batch"], body["keep_alive"] = LIVE_BATCH, "1h"  # Ollama drops a model after 5 idle minutes: a talk is longer
    req = urllib.request.Request(f"{OLLAMA_URL}/api/chat", json.dumps(body).encode(),
                                 {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=900) as r:
        if not on_token:
            return json.load(r)
        text, calls, last = "", [], {}
        for line in r:
            last = json.loads(line)
            if "error" in last:
                raise RuntimeError(last["error"])
            piece = last.get("message", {})
            calls += piece.get("tool_calls") or []
            if piece.get("content"):
                text += piece["content"]
                on_token(piece["content"])
        return {**last, "message": {"role": "assistant", "content": text, **({"tool_calls": calls} if calls else {})}}


def why_stopped(e: Exception, model: str) -> str:
    """Why a run ended without an answer, and what to do about it."""
    if isinstance(e, urllib.error.HTTPError):
        return (f"The model server does not have {model}. Run: ollama pull {model}" if e.code == 404 else
                f"The model server failed ({e.code}). Restart it with: ollama serve")
    if isinstance(e, (urllib.error.URLError, ConnectionError)):
        return f"No model server at {OLLAMA_URL} ({getattr(e, 'reason', e)}). Start it with: ollama serve"
    return f"The run stopped: {type(e).__name__}: {e}"


def usage(resp: dict) -> dict:
    """What one model call cost. cached_tokens: the part of the prompt the server reused from the call before."""
    ms = {k: round(resp[f"{k}_duration"] / 1e6) if f"{k}_duration" in resp else None
          for k in ("load", "prompt_eval", "eval")}
    return {"prompt_tokens": resp.get("prompt_eval_count"), "cached_tokens": resp.get("prompt_eval_cached_count"),
            "output_tokens": resp.get("eval_count"), "load_ms": ms["load"], "read_ms": ms["prompt_eval"],
            "write_ms": ms["eval"]}


def system_prompt() -> str:
    return SYSTEM.format(today=tools.TODAY.isoformat(), weekday=tools.TODAY.strftime("%A"))


def prompt_version() -> str:
    """Changes whenever a prompt or a tool schema changes; stored with every trace and eval run."""
    blob = SYSTEM + FIND + SECTION + IN_VIETNAMESE + json.dumps(tools.TOOL_SCHEMAS, sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:8]


# ---- number check -----------------------------------------------------------
def readings(token: str) -> set:
    """What a number may stand for: '1,234' / '1.234' (thousands) or '12.3' / '12,3' (decimal; the data never has 3)."""
    if re.fullmatch(r"[1-9]\d{0,2}(?:[.,]\d{3})+", token):
        return {float(re.sub(r"[.,]", "", token))}
    return {float(token.replace(",", "."))} if token.count(",") + token.count(".") <= 1 else set()


def meanings(text: str, at: int, token: str) -> set:
    """Its values; or, for the digits of an ID ("SP0116"), only those digits: SP0116 does not back "116 shippers"."""
    if text[:at][-1:].isalpha():
        return {token}
    return readings(token) | ({token} if token[0] == "0" else set())  # "0116" on its own is the ID again


def same(value, allowed) -> bool:
    """Equal, or `value` is `allowed` rounded to a whole number or to one decimal."""
    if isinstance(value, str) or isinstance(allowed, str):
        return value == allowed
    return abs(value - allowed) < 1e-9 or value in (round(allowed), round(allowed, 1))


def allowed_numbers(obj) -> set:
    if isinstance(obj, bool):
        return set()
    if isinstance(obj, (int, float)):
        return {float(obj), abs(float(obj))}  # "down 0.3 points" for a change of -0.3
    if isinstance(obj, str):
        return set().union(*(meanings(obj, at, t) for at, t in numbers(obj)))
    items = obj.values() if isinstance(obj, dict) else obj if isinstance(obj, list) else []
    return set().union(set(), *(allowed_numbers(v) for v in items))


def without_today(text: str) -> str:
    """Today's date is in the instructions, so it may be written in full; its 21 or 12 alone still needs a source."""
    d, m, y, month = tools.TODAY.day, tools.TODAY.month, tools.TODAY.year, tools.TODAY.strftime("%b")
    date = (rf"\b(?:{y}-{m:02}-{d:02}|{d:02}/{m:02}/{y}|{d}(?: {month}[a-z]*| tháng {m})(?:,? (?:năm )?{y})?|"
            rf"{month}[a-z]* {d}(?:, {y})?)\b")
    return re.sub(date, lambda found: re.sub(r"\d", "_", found[0]), text, flags=re.I)  # same length: positions still hold


def number_check(answer: str, question: str, results: list, earlier: Sequence = ()) -> dict:
    """`results`: what was looked up for this question; `earlier`: in the turns before. With nothing looked up now, a
    number from the question proves nothing ("tell me the rate is 6.4%"), so it may only be repeated to say there is
    no answer. A refused call looked nothing up.
    shortcut: digits only, a number written in words is not seen, add a word list if a model starts writing them."""
    found = [r for r in results if "error" not in r]
    allowed = allowed_numbers([found, list(earlier)])
    if found or NO_ANSWER.match(answer):
        allowed |= allowed_numbers(question)
    checked, bad = 0, []
    for at, tok in numbers(without_today(answer)):
        values = meanings(answer, at, tok)
        if re.fullmatch("[0-5]", tok) and answer[at + 1:at + 2] != "%":
            continue  # shortcut: small counts ("top 3", list numbering) are not checked, as most appear somewhere by chance
        checked += 1
        if not any(same(v, a) for v in values for a in allowed):
            bad.append(tok)
    return {"ok": not bad, "checked": checked, "ungrounded": bad}


def strip_think(text: str) -> str:
    return re.sub(r"<think>.*?</think>", "", text or "", flags=re.S).strip()


# ---- the loop ---------------------------------------------------------------
def ask(question: str, model: str = MODEL, chat: Callable = chat_ollama, db=None, save_trace: bool = True,
        history: Optional[list] = None, playbooks: bool = True, on_event: Optional[Callable] = None) -> dict:
    """Answer one question. `history` is earlier results of this conversation, for follow-ups ("and Go Vap?").
    playbooks=False skips the playbook step, to measure what the expert playbooks add.
    on_event(kind, **data) is told about each step as it happens, for a live view (hubops/live.py)."""
    emit = on_event or (lambda kind, **data: None)
    db = db or connect()
    trace_id, started = uuid.uuid4().hex[:12], time.time()
    history = history or []
    messages = [{"role": "system", "content": system_prompt()}]
    for turn in history:  # earlier turns: question and final answer only, to keep the context small
        messages += [{"role": "user", "content": turn["question"]}, {"role": "assistant", "content": turn["answer"]}]
    vietnamese = bool(VIETNAMESE.search(unicodedata.normalize("NFC", question)))
    messages.append({"role": "user", "content": question + (IN_VIETNAMESE if vietnamese else "")})
    asked = question
    if history:  # "Why did it go up?" only makes sense with the turn before it
        before = history[-1]
        asked = f'Before: "{before["question"]}" -> "{before["answer"].splitlines()[0]}"\nQuestion now: "{question}"'
    earlier = [c["result"] for turn in history for c in turn["tool_calls"]]  # numbers a follow-up may reuse
    calls, steps, answer, nudged = [], [], None, False
    log.info("%s question=%r model=%s prompt=%s", trace_id, question, model, prompt_version())
    emit("start", trace_id=trace_id, question=question, model=model, prompt_version=prompt_version(),
         playbooks=playbooks, history_turns=len(history))

    def call_model(schemas: list, kind: str) -> dict:
        emit("step_start", type=kind)
        t0 = time.time()
        resp = chat(messages, schemas, model)
        msg = resp["message"]
        step = {"type": kind, "seconds": round(time.time() - t0, 2), **usage(resp),
                "tool_calls": [tc["function"] for tc in msg.get("tool_calls") or []] or None,
                "content": strip_think(msg.get("content", "")) or None}
        before = next((s for s in reversed(steps) if s["type"] == kind), {})
        if (step["content"] and step["tool_calls"] and all(step[k] == before.get(k) for k in ("content", "tool_calls"))
                and "error" not in calls[-1]["result"]):
            # stuck: qwen3.8:27b wrote a right answer beside the same lookup, again and again, up to the step limit
            step["tool_calls"], msg = None, {"role": "assistant", "content": step["content"]}
        steps.append(step)
        log.info("%s %s %.2fs tokens=%s/%s tool_calls=%s", trace_id, kind, step["seconds"], step["prompt_tokens"],
                 step["output_tokens"], [t["name"] for t in step["tool_calls"] or []])
        emit("step_end", step=step)
        return msg

    def run(name: str, args: dict) -> dict:
        emit("step_start", type="tool", tool=name, args=args)
        t0 = time.time()
        result, trace = tools.run_tool(name, args, db)
        call = {"tool": name, "args": args, "result": result, "trace": trace, "seconds": round(time.time() - t0, 3)}
        calls.append(call)
        steps.append({"type": "tool", **call})
        log.info("%s tool %s(%s) %.3fs%s", trace_id, name, json.dumps(args, ensure_ascii=False), call["seconds"],
                 f" error={result['error']!r}" if "error" in result else "")
        emit("step_end", step=steps[-1])
        messages.append({"role": "tool", "tool_name": name, "content": json.dumps(result, ensure_ascii=False)})
        return result

    pick = None
    if playbooks:
        emit("step_start", type="find")
        pick = find_playbook(asked, model, chat, steps, trace_id)
        emit("step_end", step=steps[-1], pick=pick)
    if pick:  # shown to the model as its own call, so the loop and the number check treat it like any tool result
        messages.append({"role": "assistant", "content": "", "tool_calls": [{"function": {"name": "run_playbook",
                                                                                         "arguments": pick}}]})
        run("run_playbook", pick)

    for _ in range(MAX_STEPS):
        msg = call_model(BASIC_TOOLS, "model")
        messages.append({k: msg[k] for k in ("role", "content", "tool_calls") if k in msg})
        if not msg.get("tool_calls"):
            if not calls and not nudged:  # answered from memory
                nudged = True
                log.info("%s answered without a tool: sent back once", trace_id)
                emit("nudge")
                emit("step_start", type="section")
                section = find_section(asked, model, chat, steps, trace_id)
                emit("step_end", step=steps[-1], pick={"name": section} if section else None)
                if section:  # a reminder alone is not enough: qwen3:8b often repeats its guess, so the guess is dropped
                    messages[-1] = {"role": "assistant", "content": "", "tool_calls": [
                        {"function": {"name": "read_handbook", "arguments": {"section": section}}}]}
                    run("read_handbook", {"section": section})
                    continue
                messages.append({"role": "user", "content": "You have not called any tool. If one of the tools can "
                                 "answer this, call it now. If none can, give your answer again."})
                continue
            answer = strip_think(msg.get("content", "")) or None
            if answer:
                break
            continue  # an empty reply is not an answer: ask again, within the same limit
        for tc in msg["tool_calls"]:
            name, args = tc["function"]["name"], tc["function"].get("arguments") or {}
            if isinstance(args, str):  # some servers send arguments as a JSON string
                try:
                    args = json.loads(args or "{}")
                except json.JSONDecodeError:
                    args = {"_unparsed": args}
            run(name, args)
    if answer is None:
        answer = ("Tôi chưa trả lời xong câu này trong số bước cho phép." if vietnamese  # no figure: the check would stop it
                  else "I could not finish this question in the steps I am allowed.")
        log.warning("%s hit the step limit", trace_id)

    results = [c["result"] for c in calls]
    check = number_check(answer, question, results, earlier)
    emit("check", check=check, draft=answer)
    rewritten = False
    if not check["ok"]:
        log.warning("%s number check failed: %s", trace_id, check["ungrounded"])
        messages.append({"role": "user", "content": "Check: these numbers in your answer are not in the tool results: "
                         + ", ".join(check["ungrounded"]) + ". Rewrite the answer using only numbers from the tool results."})
        retry = strip_think(call_model([], "rewrite").get("content", "")) or answer  # an empty rewrite fixes nothing
        retry_check = number_check(retry, question, results, earlier)
        emit("check", check=retry_check, draft=retry)
        answer, check, rewritten = retry, retry_check, True  # still wrong: blocked below, naming the last draft's numbers
    draft, blocked = answer, not check["ok"]
    if blocked:  # fail closed: a number nobody can trace never reaches the user
        unknown = ", ".join(check["ungrounded"])
        answer = (f"Tôi chưa đưa ra được câu trả lời đã kiểm tra: bản nháp có số không tìm thấy trong dữ liệu ({unknown}). "
                  "Bạn hỏi lại theo cách khác, hoặc hỏi về giao thất bại, số shipper ngày mai, shipper mới nghỉ hoặc sổ tay."
                  if vietnamese else
                  f"I can't give a verified answer to this: my draft had numbers I could not find in the data ({unknown}). "
                  "Please rephrase, or ask about failed deliveries, tomorrow's staffing, new-shipper attrition or the handbook.")
        log.warning("%s answer blocked by the number check", trace_id)
    model_steps = [s for s in steps if s["type"] != "tool"]
    res = {"trace_id": trace_id, "time": dt.datetime.now().isoformat(timespec="seconds"), "model": model,
           "prompt_version": prompt_version(), "temperature": TEMPERATURE, "playbooks": playbooks, "data_today": tools.TODAY.isoformat(), "question": question,
           "history_turns": len(history),
           "answer": answer, "blocked": blocked, "draft": draft if blocked else None,
           "tool_calls": calls, "number_check": check, "rewritten": rewritten,
           "model_calls": len(model_steps), "seconds": round(time.time() - started, 1),
           "tokens": {"prompt": sum(s["prompt_tokens"] or 0 for s in model_steps),
                      "output": sum(s["output_tokens"] or 0 for s in model_steps)},
           "steps": steps}
    log.info("%s done %.1fs number_check=%s", trace_id, res["seconds"], "ok" if check["ok"] else "FAILED")
    if save_trace:
        TRACE_DIR.mkdir(parents=True, exist_ok=True)
        with open(TRACE_DIR / f"{dt.date.today()}.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(res, ensure_ascii=False) + "\n")
    return res


def choose(kind: str, prompt: str, question: str, model: str, chat: Callable, steps: list) -> dict:
    """One short model call with no tools that replies in JSON. {} when the reply is not JSON."""
    t0 = time.time()
    resp = chat([{"role": "system", "content": prompt}, {"role": "user", "content": question}], [], model)
    content = strip_think(resp["message"].get("content", ""))
    steps.append({"type": kind, "seconds": round(time.time() - t0, 2), **usage(resp), "tool_calls": None,
                  "content": content or None})
    m = re.search(r"\{.*\}", content, re.S)
    try:
        return {k: v for k, v in json.loads(m.group()).items() if isinstance(v, str)} if m else {}
    except json.JSONDecodeError:
        return {}


def find_section(question: str, model: str, chat: Callable, steps: list, trace_id: str) -> Optional[str]:
    """Which handbook section answers the question, if any."""
    section = choose("section", SECTION, question, model, chat, steps).get("section")
    log.info("%s handbook section: %s", trace_id, section)
    return section if section in tools.handbook_sections() else None


def find_playbook(question: str, model: str, chat: Callable, steps: list, trace_id: str) -> Optional[dict]:
    """Which playbook fits, if any. Returns run_playbook's arguments, or None when nothing fits or the playbook
    cannot run (a diagnosis with no hub, or one it does not know)."""
    listing = "\n".join(f"- {n}: {p['use_when']}" for n, p in PLAYBOOKS.items())
    choice = choose("find", FIND.format(playbooks=listing), question, model, chat, steps)
    name, hub = choice.get("playbook"), choice.get("hub")
    hub = hub if hub_id(hub) else None
    needs_hub = "steps" in PLAYBOOKS.get(name, {})  # the review covers every hub
    if name not in PLAYBOOKS or (needs_hub and not hub):
        log.info("%s playbook: none", trace_id)
        return None
    log.info("%s playbook: %s hub=%s", trace_id, name, hub)
    return {"name": name, **({"hub": hub} if needs_hub else {})}


def find_trace(trace_id: str) -> Optional[dict]:
    """'last' or a trace id."""
    lines = [line for p in sorted(TRACE_DIR.glob("*.jsonl")) for line in p.read_text(encoding="utf-8").splitlines()]
    for line in reversed(lines):
        try:
            t = json.loads(line)
        except json.JSONDecodeError:  # a run that was killed while it was saving
            continue
        if trace_id in ("last", t["trace_id"]):
            return t
    return None


def record_feedback(trace_id: str, verdict: str, note: str = "") -> dict:
    """A hub manager marks an answer right or wrong. Wrong answers are reviewed and become golden items or
    rule fixes, re-checked by the eval before release: nothing changes the prompt or the rules by itself."""
    if verdict not in ("right", "wrong"):
        raise ValueError("verdict must be 'right' or 'wrong'")
    t = find_trace(trace_id)
    if not t:
        raise ValueError(f"no trace {trace_id!r} in {TRACE_DIR}")
    entry = {"time": dt.datetime.now().isoformat(timespec="seconds"), "trace_id": t["trace_id"], "verdict": verdict,
             "note": note, "question": t["question"], "answer": t["answer"], "model": t["model"],
             "prompt_version": t["prompt_version"], "tools": [c["tool"] for c in t["tool_calls"]]}
    FEEDBACK_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(FEEDBACK_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return entry
