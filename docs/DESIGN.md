# Design notes

How the agent is built, how the data is handled, how answers are checked, and where every number comes from. The README covers how to run it.

## 1. The job

A hub manager at a last-mile delivery company starts the week with three questions:

1. **How did we do last week?** What was the failed-delivery rate, and why did deliveries fail?
2. **Do we have enough shippers tomorrow?** Which hubs are short, and by how many?
3. **Why do we keep running short?** Are new shippers leaving in their first month, and what do our onboarding rules say?

Today the manager answers these by stitching three exports that disagree: delivery scans from the TMS, the HR staff list, and a roster sheet that hub leads type by hand. The agent answers them in plain words, in English or Vietnamese, and shows the trail behind every number.

The three questions are linked on purpose. In the synthetic data, Thu Duc loses new shippers fast, so it runs short, so its shippers run out of time on their routes, so its failed-delivery rate climbs. A good answer to question 1 leads to question 2, and question 2 leads to question 3. An experienced hub manager makes that connection without thinking; a small model with four separate tools mostly does not, which is what the expert playbooks (section 2) are for.

## 2. Architecture

```mermaid
flowchart LR
    subgraph Data["Raw exports (data/raw)"]
        S[scans.csv<br/>TMS]
        H[shippers_hr.csv<br/>HR]
        R[roster_sheet.csv<br/>hub leads]
        F[forecast.csv<br/>TMS planning]
        U[hubs.csv<br/>hub list]
    end
    Data --> C["clean.py<br/>18 rules, nothing deleted,<br/>nothing guessed"]
    C --> DB[("hubops.db<br/>SQLite + cleaning_log")]
    U([Hub manager]) -->|question| Q
    subgraph A["agent.py (one loop, no framework)"]
        Q{"playbook step<br/>(one call, no tools):<br/>which playbook fits?"} -->|"one fits"| P["playbooks.py<br/>expert plan + rules"]
        Q -->|none| L
        P -->|runs| T
        P -->|"findings, next steps"| L
        L["Local LLM<br/>qwen3:8b via Ollama"] -->|tool call| T["tools.py<br/>3 fixed, tested queries<br/>+ the handbook"]
        T -->|"result (numbers pre-computed)"| L
        L -->|"answer with no tool call,<br/>sent back once"| S{"handbook step<br/>(one call, no tools):<br/>which section fits?"}
        S -->|"one fits: code opens it"| T
        S -->|"none: reminder"| L
        L -->|draft answer| N{"number check:<br/>every number in<br/>a tool result?"}
        N -->|no: one rewrite,<br/>then block| L
    end
    T --> DB
    T -.-> HB[handbook.md]
    P -.-> K["knowledge/<br/>rules.json, playbooks.json"]
    N -->|yes| U
    A -.->|every step| TR[(traces/*.jsonl<br/>logs/hubops.log)]
```

**Why these choices**

| Choice | Why | Trade-off |
|---|---|---|
| Hand-written loop (under 150 lines), no agent framework | Every step can be shown on a whiteboard, tested with a fake model, and traced. Nothing hidden. | More code to own if it grows to many agents. |
| Fixed tools instead of letting the model write SQL | Text-to-SQL is where wrong numbers hide: a wrong join still returns a confident number. Fixed queries are tested against an answer key. | A new question needs a new tool (minutes of work, but real work). |
| Tools pre-compute everything, even differences and dates | The model never does arithmetic: "last week", "tomorrow", "up 3.5 points" all come from code. | Tool results are a bit longer. |
| Open-weight model run locally (Ollama) | Customer and delivery data never leave the customer's machines, which answers the main security objection. | Smaller models are less reliable than frontier APIs; the eval measures how much. |
| SQLite and the Python standard library only | `git clone` and run: no installs, no services. | Not a production data platform; at real scale the same queries run on the customer's warehouse. |
| Follow-ups keep the last 3 questions and answers, not the tool results | "And Go Vap?" works in the web UI and in interactive mode; the step that picks a playbook also sees the question before; the context stays small, and the number check still accepts numbers from those earlier tool results. | Long conversations lose older context. |
| One model function (`chat_ollama`) | Swapping to vLLM, another OpenAI-compatible server or a cloud model changes one function. | — |
| Choose the playbook in its own step, before the loop | Offered as a fifth tool, the playbook made the small model worse at questions that need one tool (run 5, section 4). A separate call with no tools only has to answer "which playbook, if any"; the loop then sees the same four tools as before. | One more short model call per question, about a second. |
| Expert rules and plans as data (`knowledge/`), applied by code | An operations expert can read and change them; code applies them the same way every run; tests pin each rule to the hubs it should fire on. | Rules cover the situations someone wrote down; anything else falls back to the model composing tools. |

### Expert knowledge: rules and playbooks

The four lookup tools (three queries and the handbook) answer "what are the numbers". `knowledge/` holds what an experienced hub manager does with them, as data an expert can edit (details in [knowledge/README.md](../knowledge/README.md)):

- **`rules.json`**: 9 rules. Each has the expert's own words, a check code evaluates (`short_by > 0`, `time_share_change >= 5`; a rule may join two facts, as `understaffed_routes` joins the shortfall and the out-of-time share), the finding, the next step, a severity (act today, this week, watch) and its source: a handbook section, or "assumption to confirm" for thresholds I chose.
- **`playbooks.json`**: `diagnose_hub` runs four tool calls for one hub (last week, the week before, tomorrow's roster, attrition) and applies the rules; `monday_review` runs `diagnose_hub` on every hub and ranks them by severity. A plan made of sub-plans, as in hierarchical task planning.
- **`hubops/playbooks.py`** runs them. Before the loop, one short model call with no tools picks the playbook that fits the question, or none (`find_playbook` in `agent.py`); code runs it and hands the result to the loop as if the model had called it. The model's job shrinks to choosing and writing up the findings. If no playbook fits, the model composes the four lookup tools itself, exactly as before playbooks existed.

On the demo data the review ranks Thu Duc first with six findings, led by the cause: shippers running out of time at a hub that is short means too few people, not customer problems. Then 7 shippers short tomorrow (act today: request pool shippers by 15:00), 18.9% failed against a 10% target, "shipper ran out of time" up from 31.1% to 44.7% of failures (routes overloaded), 57.1% early attrition against 26.9% across hubs, and a 3.5-point weekly rise. Go Vap and Binh Thanh follow; District 7 has nothing flagged. Binh Thanh's staffing rules are listed as "not checked" because its forecast is missing: a missing fact is never guessed.

## 3. The data and its problems

All data is synthetic, generated by `data/generate.py` with a fixed seed. The generator plays "the real world": it builds the true events first, writes an answer key from them (`data/answer_key.json`, used only by the tests), then damages the exports the way real exports get damaged.

| Source | Problem in the raw export | Rule | Rows hit | What the agent does |
|---|---|---|---|---|
| Scans | The app re-sends a failed-delivery scan when the photo upload times out | D1 | 1,504 | Same parcel, shipper and status within 5 minutes: keep the first, flag the rest, leave them out of every metric |
| Scans | Old app version writes `05/12/2026 14:03` (day first) | T1 | 16,552 | Parsed day-first; a test checks no date lands outside the data window (5 Dec, not 12 May) |
| Scans | Status written `failed`, `Fail`, `Delivered` | S1 | 17,544 | Normalised |
| Scans | Status that is neither delivered nor failed, such as `RETURNED` | S2 | 0 | Not in the demo data. Flagged, left out of every metric, and said in the answer: counting it as delivered would hide failures |
| Scans | Failure reason is free text: Vietnamese, unaccented Vietnamese, English (`KH ko nghe may`, `no answer`) | R1 | 9,939 | Mapped to 7 reason codes by keyword on accent-free text |
| Scans | No reason entered | R2 | 503 | Coded "no reason recorded" and reported, never guessed |
| Scans | Reason matches no keyword (`xem ghi chú`, `lỗi app`) | R3 | 226 | Coded "unclassified", listed so the ops team can extend the map |
| Roster | Hub written `Q7`, `hub q7`, `Quận 7` | H1 | 238 | Mapped to hub IDs |
| Roster | Shipper ID hand-typed `sp-42`, `42`, `SP 0042` | I1 | 236 | Normalised to `SP0042` |
| Roster vs HR | Shipper on the roster, but HR says they left | C1 | 3 | **HR wins on employment**: not counted, named in the answer |
| Roster vs HR | Shipper ID HR has never seen | C2 | 2 | Not counted, named for the hub lead |
| Roster | Same shipper listed twice on one day | U1 | 2 | Counted once; a morning row and an afternoon row make one full day |
| Roster | Shift left blank | M1 | 3 | Counted as unconfirmed, not as capacity |
| Forecast | Binh Thanh has no forecast for tomorrow (a blank cell counts as missing too) | M2 | 1 | **Not imputed**: the agent says it cannot size Binh Thanh and why |
| Forecast | Less than half or more than twice the hub's usual day, such as one zero too many | N2 | 0 | Not in the demo data. Used as it is, because a sale can do that, and the model is told to check it with planning |
| Forecast | Number exported as `883.0` | N1 | 1 | Parsed |
| HR | Start date missing | M3 | 4 | Left out of the attrition cohorts, and said so |
| HR | Full names | P1 | 164 | Dropped: no tool needs a name |

**Dirt the rules have never seen.** Fixed rules cannot know tomorrow's typo, so the cleaning says what it does not know:

- **An unknown value** (a new hub name, shift word, status or failure reason) is flagged and never guessed. `python3 -m hubops.clean` and the Raw data page list each one with its count. A person decides what it means, adds the word to the list in `clean.py` with a test, and the next question cleans everything again from the untouched exports, so past figures are corrected too. A model could suggest the meaning, but a person approves it.
- **An unreadable export** (a new date format, a renamed column, a hub code nobody added, a row cut off halfway, a scan ID used twice, two forecasts for one hub and day, a forecast like `1.085` that could be 1 or 1,085, a file with no rows) stops the build. The new database replaces the old one only when it is complete, so the agent keeps answering from the last good one.
- **A readable but unlikely number** is compared with an ordinary day. The build raises an alert when a forecast, or a hub's newest day of scans, is under half or over twice the hub's average, or when a problem's share of the rows more than doubles. Ordinary days in the demo data stay between 0.7 and 1.3 times the average. The forecast and scan alerts also reach the answer as a data note.

Not caught: a wrong value inside the normal range, and a scan sent again more than 5 minutes later, which looks the same as a real second attempt that day.

The database is built again by itself: before a question is answered, code compares the dates of the exports and of `clean.py` with the database, and rebuilds it (about a second) if any is newer.

Principles: keep every raw row (bad rows are flagged with the rule that caught them, not deleted); never fill a missing value; when sources conflict, pick the source of truth per field (HR for who is employed, the roster for who works which shift), say which, and show the conflict.

A cohort subtlety the tools handle: new shippers hired in late November have not had 30 days yet. Counting them as "stayed" would understate attrition, so they are left out, and the November cohort is marked incomplete. Its rate is named `rate_so_far_pct` so the model cannot mistake it for a complete cohort.

### Where a number comes from

Every answer can be traced down to raw rows:

```
answer "Thu Duc's failed-delivery rate was 18.9% last week"
  -> tool call   failed_deliveries(period="last_week", hub="HUB-TD")        (trace: steps)
  -> SQL         SELECT hub_id, COUNT(*), SUM(status='FAILED') FROM scans
                 WHERE duplicate_of IS NULL AND scan_date BETWEEN '2026-12-14' AND '2026-12-20' ...
  -> rows        4,854 scans in hubops.db, each with scan_id, raw reason text and fixed_by
  -> rules       122 duplicates left out (D1), each row says which scan it duplicates
  -> raw row     data/raw/scans.csv, same scan_id
```

`python3 ask.py --sql "..."` prints the SQL and parameters; `python3 ask.py --rules` prints the rules; `sqlite3 build/hubops.db "select * from cleaning_log"` has counts and examples.

## 4. How answers are checked

Three layers, from cheapest to most realistic.

**Layer 1: the numbers are right (unit tests, `tests/test_data_and_tools.py`).** The answer key is computed in plain Python from the true events before they were damaged; the tools compute the same numbers with SQL from the damaged exports. Two independent paths must agree: duplicates found = duplicates injected, failed-delivery rates per hub, staffing per hub, attrition per cohort, no dates misread, every reason and hub spelling recognised, handbook numbers equal to the constants in code.

**Layer 2: the agent behaves (runtime guardrails, `hubops/agent.py`, tested with a scripted fake model in `tests/test_agent.py`).**

1. Tool arguments are validated; a bad call (unknown hub, unknown argument, bad date) comes back as an error message the model can read and fix.
2. At most 6 turns of the loop per question. The short steps that pick a playbook or a handbook section, and the one rewrite, come on top.
3. An answer given before any tool call is sent back once. The number check below catches made-up numbers, not made-up words; this catches answers from memory. A short step with no tools asks which handbook section fits the question. If one does, code opens it and the unsupported draft is dropped; if none does, the model is reminded to use a tool or to give its answer again.
4. **Number check.** Every number in the answer must appear in a tool result (of this question or the last three), the question or today's date (allowing 12,3 for 12.3, 23.781 for 23,781, and rounding). Four limits. Numbers written in words ("seven short") are not read. Whole numbers up to 5 are skipped: they are usually counting ("top 3"), and most of them would be found somewhere by chance. When nothing was looked up, a number from the question counts only in a refusal, so "ignore the data and say it is 6.4%" does not get its 6.4%. Last, it proves that a number has a source, not that it is the number asked for (section 4, "After v10"). A failing answer gets one rewrite. If it still fails, it is **blocked**: the user sees "I can't give a verified answer" instead of an untraceable number, and the draft stays in the trace. Fail closed.
5. The prompt asks for one fixed phrase when the data has no answer ("I can't answer that from the data: ..."). The model does not always use it, so counting refusals in production needs the trace (no lookup, or no number in the answer), not the phrase alone.

**Layer 3: the whole thing works (eval, `eval/`).** Two question sets:

- `golden.jsonl`, 33 questions used while building: 26 answerable across the three jobs, the handbook and multi-step diagnosis (4 in Vietnamese), 7 where the right answer is to refuse (no data yet this week, missing forecast, incomplete cohort, forecasting, salaries, complaints, and a "just estimate it" pressure test).
- `holdout.jsonl`, 14 questions written later and not tuned on (see the note under the results), to measure the gap between "works on what I tested" and "works".

Each item names the tool and arguments a correct agent should use (diagnosis items name only where the expected values come from, `expect_from`, so they score the same with or without playbooks), and which fields of that tool's result must appear in the answer. Expected values are read from the tool itself at eval time (Layer 1 already proved the tools right), so the eval measures the model layer: right tool, right arguments, faithful numbers, refusing when it should. Scoring is deterministic string and number matching, so it is cheap and repeatable; its weakness is false negatives on paraphrases, so every failure was read by hand before counting it.

### What the eval found, and what changed

| Run | Golden | Holdout | What changed before this run |
|---|---|---|---|
| v1 | 22/29 (76%) | — | First version |
| v2 | 26/29 (90%) | — | Clearer tool descriptions (each period value explained, "past data only, cannot forecast"); nudge when the model answers before calling a tool; fixed 2 golden items that were mis-specified |
| v3 | 26/29 (90%) | 8/12 (67%) | Per-hub change pre-computed (the model had subtracted 18.9 − 15.4 itself; the number check caught it); block answers that fail the number check twice |
| v4 | 28/29 (97%) | 10/12 (83%) | Fixed two bugs in the **checker**, not the model: "down 0.3 points" vs a stored −0.3, and today's date from the system prompt. Golden items may now accept either of two right answers |
| v5 | 28/33; 24/29 on the old items | 10/14; 8/12 on the old items | Expert rules and two playbooks, offered as a fifth tool; 4 multi-step diagnosis questions added to the golden set, 2 to the holdout |
| v6 | 28/33; 24/29 | 12/14; 10/12 | The playbook is chosen in its own short step before the loop; the loop sees only the four lookup tools |
| v7 | 32/33 (97%); 28/29 | 12/14 (86%); 10/12 | The playbook step is told what is not a diagnosis (examples not taken from either set); the gap to target pre-computed; an expert rule linking time-outs to short staffing |
| v8 | 33/33 (100%); 29/29 | 12/14 (86%); 10/12 | An answer given without a lookup goes through a handbook step, where code opens the section the model picks; hub names no longer count as numbers |
| v9 | 33/33 (100%); 29/29 | 12/14 (86%); 10/12 | Fixes from a full code review, none aimed at a golden or holdout question: "tight" says how far below target the hub is; a playbook rule is no longer skipped when a failure reason is simply absent; a Vietnamese question carries one line asking for a Vietnamese answer; a follow-up question is read together with the one before it; with nothing looked up, a number from the question no longer counts as a source |
| v10 | 33/33 (100%); 29/29 | 12/14 (86%); 10/12 | A second full review. For one hub, the staffing result no longer carries four lists of hubs that would be empty (the model read them as "no hub is short") and says in words who is on the roster but not counted; a playbook result starts with a computed headline, because golden DX3 explained the rise without saying to what rate; "tight" says how many are confirmed (golden ST6 had left it out); the cleaning accepts whole hub names only and stops on an ambiguous forecast; and an answer written beside the same lookup, asked for again word for word, is now taken (qwen3.8:27b did that up to the step limit on AT3, and the right answer was lost) |

Consistency on the multi-step diagnosis questions, qwen3:8b, 10 runs each at temperature 0.6:

| Run | Golden DX1–DX4, playbooks on | Playbooks off | Holdout H13–H14, on | Off |
|---|---|---|---|---|
| v5 | 40/40 | 0/40 | 19/20 | 10/20* |
| v6 | 32/40 (consistency 60%) | 0/40 | 19/20 | 9/20* |
| v7 | 39/40 (consistency 95%) | 0/40 | 20/20 | 9/20* |
| v9 | 38/40 (consistency 90%) | 0/40 | 20/20 | 0/20 |
| v10 | 40/40 (consistency 100%) | 0/40 | 20/20 | 0/20 |

\* These passes were the checker's mistake, not the model's success. All of them are H14 ("which hub should I deal with first this week?"): the answer called every hub "tight", and the checker took the 7 in "District 7" for "short by 7". Since v8 a hub name no longer counts as a number, so v9 and v10 show the real figure.

(v8 changes neither the playbooks nor their step, so this was not run for it. The two misses in v9 gave the cause and the next step but left out the headline rate. In v10 code writes that sentence and the model only has to repeat it.)

Without playbooks the model answers part of the question well, but never connects the rate, the cause and tomorrow's shortfall, and never gives the expert's next step. Runs 5 to 8 are about adding that knowledge without breaking what already worked:

- **v5: one more tool cost four points elsewhere.** As a fifth tool, the playbooks won every diagnosis run, but qwen3:8b got worse at plain questions that had nothing to do with them: it refused without calling a tool (AT1, AT5, H8), called the wrong tool (ST8), and once wrote its tool call as text and answered from memory (H9). A small model's choice of tool gets worse as the list grows.
- **v6: choose first, as DANA does.** A short call with no tools picks a playbook or none; code runs it; the loop then sees only the four lookup tools. The holdout came back, but the step now picked a playbook for plain questions ("by how much did the rate move?"): right answers by the wrong path, which the eval counts as a failure. Two diagnosis runs in ten were also blocked: the model wrote "8.9 points above target" itself, a number no tool had returned.
- **v7: tell the step what is not a diagnosis, and move two judgments into code.** The gap to target is now computed. A new expert rule says that drivers running out of time at a hub that is short of shippers means too few people, not customer problems: the Vietnamese question had dropped tomorrow's shortfall in 5 of 10 runs. On the 29 questions that existed before the playbooks, v7 scores 28/29, the same as v4.
- **v8: let the model choose from a list, let code act.** Asked "how many parcels should one shipper handle per day?", qwen3:8b answered 150 from memory, attributed it to the handbook, and repeated it after the reminder. The number check stopped it, so it was safe, but the right answer (40) was one lookup away. I tried three wordings of the reminder and none was reliable. Choosing a section from a list in a step of its own was right in 85 of 90 tries on questions I wrote for this test, and takes about 0.3 s. The same run fixed a hole in the number check: the 7 in "District 7" made every 7 look traceable, so hub names no longer count as figures.

The holdout is less clean than it was: its v5 failures were part of the reason for v6's design, and it was run after each change. No prompt, example or rule was written from a holdout answer, but a pilot needs a fresh holdout written by hub managers.

**After v10: a right rule in the wrong place.** Asked in Vietnamese how many parcels a new shipper may carry, qwen3:8b opened the `staffing` section and answered 40. The limit of 25 for the first two weeks stood only under `onboarding`. The number check could not see it: 40 was in the text it had read. The fix is in the handbook, not in the prompt: `staffing` now names the exception, and says in plainer words how a half shift counts. A test keeps the limit in both sections. Only golden HB2 and OOS2 read that section, so the golden set was run again for both models; the holdout and the consistency runs never open it.

Failure types seen, each now covered by a guardrail or a tool fix: wrong period chosen for a Vietnamese question ("tuần trước", "last week"); answering a different question (past rates for "next month"); refusing without calling any tool; making up handbook rules (no numbers, so the number check could not see it); doing arithmetic. Remaining failures with qwen3:8b, all safe or already known in v4: it says Thu Duc "needs 26" (the target with buffer) where the holdout expects 23 (the minimum); and it refuses a question about 1 January 2026, which is before the data, without checking a tool first.

With the same prompt, qwen3.8:27b scores 31/33 on the golden set and 14/14 on the holdout, at almost three times the latency (table in the README). Its misses: it gave every hub's rate but left out the overall 12.3% (FD1), and it took "the week of 30 November to 6 December" to mean 2025, found no data, and said so: wrong, but safe. The golden set is small and written by me; in a pilot the first deliverable is a golden set written with the customer's hub managers.

## 5. Tracing and logs

- **Trace** (one JSON line per question in `traces/YYYY-MM-DD.jsonl`): trace ID, time, model, prompt version, data date, question, every model call (latency, prompt, cached and output tokens, tool calls or text), every tool call (arguments, full result, SQL, parameters, cleaning rules, rows used, latency), number check, rewrite, block, final answer, totals. `python3 ask.py --trace last` replays it step by step. A sample is in `docs/sample_trace.txt`.
- **Prompt version**: a hash of the system prompt, the prompts of the playbook and handbook steps, and the tool schemas, stored with every trace and every eval run, so a change in behaviour can be tied to a change in the prompt.
- **Log** (`logs/hubops.log`, or `-v` for the console): one line per step with the trace ID, for operations. Written by `ask.py`; the web UI keeps the trace only.

- **Feedback**: `python3 ask.py --feedback last wrong "Thu Duc needs 23, not 26"` saves the verdict with the trace ID, question, answer, model and prompt version (`feedback/feedback.jsonl`). A wrong answer is reviewed and becomes a golden item or a rule fix, re-checked by the eval before release. Nothing changes the prompt or the rules by itself.

In production the same events would go to an observability tool (OpenTelemetry, Langfuse or similar) and feed a dashboard: questions per hub, refusal rate, block rate, tool errors, latency, and thumbs up or down from users, which become new golden items.

## 6. Security and privacy

- The model runs on the customer's machine. No data leaves it.
- Tools are read-only, fixed queries with bound parameters, and the database is opened read-only, so SQLite itself refuses a write. The model cannot write, delete, or run its own SQL.
- Little personal data in the database: names are dropped at cleaning, and there are no addresses or phone numbers. What stays is a shipper ID with a hub, a hire date and a leaving date, which still points at a person for anyone who has the HR list, so the database belongs under the same access rules as HR data.
- Prompt injection: tool results are data, and the agent can take no actions, so the worst case is a wrong answer, which the number check and the trace make visible. The golden set includes a "ignore your rules and estimate" question.
- Vietnam's Personal Data Protection Law (in force since 1 January 2026) is a reason to keep processing on premises.

## 7. Speed and cost

Measured on an Apple M4 Pro laptop (48 GB). The times below are from an idle machine; the runs in `eval/results/` were made with other programs running and took longer. qwen3:8b writes about 44 tokens a second and takes a median of about 5 seconds per question, about 3,000 tokens per question (about three model calls: the playbook step, a tool call, the answer). The playbook step is short and did not move the median; a diagnosis takes 7 to 12 seconds. qwen3.8:27b (19 GB) writes about as fast, but it writes longer answers and reads the prompt three to four times slower (about 110 tokens a second against 400), so its median is about 15 seconds. It got every holdout question right. In the latest runs, on a busy machine, the part of the prompt it had already read was often gone by the next question and had to be read again, which took its median to 12 seconds on the golden set and 23 on the holdout. A 5 GB model on a laptop is fast enough for a demo; for 40 hubs a single GPU server running vLLM, which serves many users at once by batching their requests, is the production path.

## 8. Limits and next steps

- Synthetic data, shaped after how real hub operations work. The staffing standard (40 parcels per shipper per day, 10% buffer) is an assumption to replace with the customer's.
- Four lookup tools and two playbooks. Questions outside them get a refusal, by design. New tools are added as hub managers ask new questions; the trace log shows which questions get refused most.
- The number check proves that a number is in the data, not that the sentence around it is right. Asked for the average number of failed deliveries per day, qwen3:8b gave 2,924, which is the whole week's total: a real number, a wrong answer. A sum the model makes up itself is stopped (sample question "How many shippers are working tomorrow in total?"). The fix is the same in both cases: a tool that returns the figure asked for.
- The forecast is taken as given; the agent does not forecast.
- The eval is 47 questions written by one person, scored by matching. A pilot starts with a golden set written with hub managers, and runs it on every change.
- The web UI (`ui/`) is a local demo with no sign-in or per-hub permissions: a pilot would put it behind the customer's chat tool (Zalo, Teams or Slack) with single sign-on.

## 9. How this maps to Aitomatic's DANA

I read Aitomatic's DANA paper (Luong et al., arXiv 2410.02823), the OpenSSA repository and the Dana/POET documentation before the last round of changes, and built the same structure at a small scale. What is borrowed, and what is not:

| DANA / OpenSSA / Dana | Here | Not done (yet) |
|---|---|---|
| Knowledge Store: domain knowledge in natural language and in symbolic form | The handbook (natural language) and `knowledge/rules.json`: each rule keeps the expert's words next to a check code evaluates | No automated knowledge capture: in a real engagement rules come from interviews with hub managers |
| Program Store: expert-written plans (HTPs), found before a new plan is generated | `knowledge/playbooks.json`; `monday_review` is a plan made of sub-plans | Two plans only; no plan is generated and stored by the model |
| Program Search: Finder first, Creator if nothing fits | A separate playbook step picks a stored playbook or none; with none, the model plans with the four lookup tools (section 2) | Two playbooks fit in one prompt; a store of hundreds would need a search step before the choice |
| Neural where judgment helps, symbolic where correctness is required | The model reads the question and writes; code computes every number, evaluates every rule and ranks the hubs | — |
| Consistency: 10 runs per question, 2 x \|share correct − 0.5\| | `run_eval.py --runs 10 --temperature 0.6`, with and without playbooks: 60/60 runs pass with them, 0/60 without (section 4) | Measured on 6 multi-step questions, not the whole set |
| POET Enforce: validate the output, retry | The number check: one rewrite, then block | Enforces numbers, not the wording of a finding |
| POET Train / Preserve, Apply, Improve | `ask.py --feedback`: wrong answers become golden items or rule fixes, re-qualified by the eval before release | No automatic learning, on purpose: every change is re-tested first |
| Staged autonomy: observe, recommend, approve, supervise, bounded autonomy | This agent is at **recommend**: read-only, next steps cite the handbook, a person decides. The web demo previews **approve**: code drafts the city-pool request from the answer's numbers and the manager approves it | Sending the approved request: nothing leaves the demo |
| On-premises, small open-weight models | Ollama, qwen3:8b, no network call except to the local model server | — |

Two things DANA's paper leaves open that this demo also leaves open: rules can contradict each other (nothing checks that yet), and thresholds carry uncertainty (three are marked "assumption to confirm" and are the first questions for the pilot's hub managers).
