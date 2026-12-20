# Hub Ops Agent

A small AI agent that answers a last-mile delivery company's daily operations questions from messy data, runs on a local open-weight model, and shows where every number comes from.

Everything here is fictional: the company, the people and the data are synthetic. The one-page brief is in [BRIEF.md](BRIEF.md); how it is built and checked is in [docs/DESIGN.md](docs/DESIGN.md).

## What it answers

A hub manager's Monday, in English or Vietnamese:

1. **How did we do last week?** Failed-delivery rate, change, worst hub, and why deliveries failed.
2. **Do we have enough shippers tomorrow?** Which hubs are short, tight or fine, and by how many.
3. **Why do we keep running short?** Are new shippers leaving in their first 30 days, and what do our onboarding rules say?

And the questions that join them: **"Why did Thu Duc's rate go up?"** or **"Which hub needs me first this week?"** An expert playbook answers those the way an experienced hub manager would: Thu Duc failed 18.9% of attempts (target 10%) because its shippers ran out of time (31.1% → 44.7% of failures), because it is 7 shippers short tomorrow, because 57.1% of its new shippers leave within 30 days. Next step, from the handbook: request pool shippers by 15:00 today.

The data has real problems, and the agent deals with them. The TMS re-uploads scans, dates come in two formats, failure reasons are free text in three styles, the hand-typed roster lists people HR says have left, and one hub's forecast is missing. That last one gets "I can't size Binh Thanh: no forecast", never a guess.

## Run the demo

You need Python 3.9 or newer (standard library only: nothing to `pip install`) and [Ollama](https://ollama.com).

```bash
ollama pull qwen3:8b          # about 5 GB
git clone <this repo> && cd hub-ops-agent
python3 ask.py "Which hubs are short of shippers tomorrow?"
```

The database builds itself from `data/raw/` on first run. The dataset's "today" is Monday 21 December 2026.

```
$ python3 ask.py "Which hubs are short of shippers tomorrow?"

Thu Duc is short of shippers tomorrow.

- **Short hubs**: Thu Duc (short by 7 shippers)
- **Tight hubs**: Go Vap (below target by 3)
- **No forecast**: Binh Thanh (no parcel forecast for 2026-12-22)
- **Data note**: Binh Thanh has no forecast, so its need is not estimated.

How this answer was made
  1. staffing_gap(date='tomorrow', hub='all')
     rows used: 107
     cleaning rules behind these rows: H1, I1, U1, C1, C2, M1, N1, M2  (python3 ask.py --rules)
  number check: 5 number(s) in the answer, all found in tool results
  qwen3:8b · 2 model call(s) · 2,789 prompt + 115 output tokens · 11.9 s · trace 490ea212daba
```

More ways to run it:

```bash
python3 ask.py                                   # interactive, understands follow-ups
python3 ask.py --sql "What was our failed-delivery rate last week?"   # show the SQL behind each number
python3 ask.py --trace last                      # replay the last question step by step
python3 ask.py --rules                           # the 16 data-cleaning rules
python3 ask.py "Which hub needs my attention first this week?"       # expert playbook: all hubs, ranked
python3 ask.py --feedback last wrong "Thu Duc needs 23, not 26"      # mark an answer for review
python3 -m hubops.clean                          # rebuild the database and print the cleaning log
python3 data/generate.py                         # regenerate the synthetic data (seeded, same output)
HUBOPS_MODEL=qwen3.8:27b python3 ask.py "..."    # any Ollama model with tool calling
```

## Check that it works

```bash
python3 -m unittest discover -s tests            # 37 tests, a few seconds, no model needed
python3 eval/run_eval.py                         # golden set, 33 questions, about 4 min with qwen3:8b
python3 eval/run_eval.py --set holdout           # 14 questions never used for tuning
python3 eval/run_eval.py --model qwen3.8:27b     # compare models
python3 eval/run_eval.py --only DX1,DX2,DX3,DX4 --runs 10 --temperature 0.6 [--no-playbooks]   # consistency
```

- **The unit tests** check that cleaning and tools recover the truth: the data generator writes an answer key from the true events before damaging them, and the SQL tools must reach the same numbers from the damaged exports.
- **The eval** checks the model layer: right tool, right arguments, the expected numbers in the answer, a refusal when the data cannot answer, and every number traceable. Results, with every answer and its full trace, are in [eval/results/](eval/results/).

Latest results (Apple M4 Pro laptop, 48 GB):

| Model | Golden set (33) | Holdout (14, not tuned on) | Untraceable numbers shown to the user | Median time per answer | Download |
|---|---|---|---|---|---|
| qwen3:8b (default) | 32/33 (97%) | 12/14 (86%) | 0 | 5 s | 5.2 GB |
| qwen3.8:27b | 31/33 (94%) | 14/14 (100%) | 0 | 14 s | 19 GB |

On the six multi-step "why" questions, run 10 times each at temperature 0.6, qwen3:8b passes **59 of 60 runs with the expert playbooks and 9 of 60 without them**. The bigger model does better on the holdout; the smaller one is 2.5 times faster and is the default so the demo runs on a laptop. How the score went from 76% to 97%, and what each failure taught, is in [docs/DESIGN.md](docs/DESIGN.md#what-the-eval-found-and-what-changed).

## How it works

```mermaid
flowchart LR
    Raw["Raw exports<br/>scans, HR, roster, forecast"] --> Clean["clean.py<br/>16 rules: flag, never guess"] --> DB[("SQLite")]
    Q([Question]) --> Find{"Does an expert<br/>playbook fit?"}
    Find -->|yes| PB["Expert playbooks<br/>knowledge/ rules + plans"] --> Tools
    PB -->|findings| LLM
    Find -->|no| LLM["Local LLM<br/>(Ollama)"]
    LLM -->|tool call| Tools["4 fixed, tested queries<br/>+ handbook"] --> DB
    Tools -->|numbers, pre-computed| LLM
    LLM --> Check{"Number check:<br/>every number<br/>in a tool result?"}
    Check -->|yes| A([Answer + trace])
    Check -->|"no: one rewrite,<br/>then blocked"| LLM
```

- **The model chooses, code computes.** The model picks a tool and its arguments. Every number, including differences and dates like "last week", comes from SQL. The model never does arithmetic.
- **Fixed tools, not text-to-SQL.** Four read-only queries, tested against the answer key. A bad argument comes back as an error the model can fix.
- **Expert knowledge as data.** [knowledge/](knowledge/) holds 9 rules an experienced hub manager applies (each with the expert's words, a check code evaluates, the next step and its source) and 2 playbooks that say which tools to run in which order. Code applies them, so a why-question gets the same diagnosis on every run. A short first step picks the playbook, so the extra option does not distract the model on simple questions. The structure follows Aitomatic's DANA architecture ([docs/DESIGN.md](docs/DESIGN.md#9-how-this-maps-to-aitomatics-dana)).
- **Number check.** Every number in an answer must appear in a tool result. If one doesn't, the model gets one rewrite; if it still fails, the answer is blocked instead of shown.
- **Feedback.** `--feedback` marks an answer right or wrong, saved with its trace id and prompt version. Wrong answers become golden items or rule fixes, re-checked by the eval before release: nothing changes itself.
- **Traces and logs.** Each question writes a trace to `traces/` with every model call (latency, tokens), every tool call (arguments, result, SQL, cleaning rules), the number check and the prompt version. Each step also writes a log line to `logs/hubops.log`. A sample is in [docs/sample_trace.txt](docs/sample_trace.txt).

## Repo layout

```
ask.py                    command line: ask, show SQL, replay traces, feedback
hubops/clean.py           raw exports -> SQLite, 16 cleaning rules, cleaning log
hubops/tools.py           the 4 query tools, run_playbook, and the schemas the model sees
hubops/playbooks.py       runs an expert playbook: tool steps, facts, rules, ranking
hubops/agent.py           the playbook step, the agent loop, guardrails, number check, tracing, feedback
knowledge/                expert rules and playbooks, as data an ops expert can edit
data/generate.py          synthetic data generator (fixed seed) and answer key
data/raw/                 the damaged exports the agent reads
data/docs/                the (fictional) hub operations handbook
eval/golden.jsonl         33 questions used while building
eval/holdout.jsonl        14 questions not tuned on
eval/run_eval.py          scores a model on a question set; repeated runs measure consistency
eval/results/             latest results per model, the consistency experiment, earlier runs in history/
tests/                    unit tests (data, tools, playbooks, agent loop with a fake model)
docs/DESIGN.md            architecture, data handling, checks, eval history, limits
```

## Limits

Synthetic data; assumed staffing standard; two expert thresholds are my assumptions to confirm with hub managers; four query tools, so other questions get a refusal; follow-ups remember only the last 3 turns; a small eval written by one person. Details are in [docs/DESIGN.md](docs/DESIGN.md#8-limits-and-next-steps).
