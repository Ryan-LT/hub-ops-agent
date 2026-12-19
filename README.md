# Hub Ops Agent

A small AI agent that answers a last-mile delivery company's daily operations questions from messy data, runs on a local open-weight model, and shows where every number comes from.

Everything here is fictional: the company, the people and the data are synthetic. The one-page brief is in [BRIEF.md](BRIEF.md).

## What it answers

A hub manager's Monday, in English or Vietnamese:

1. **How did we do last week?** Failed-delivery rate, change, worst hub, and why deliveries failed.
2. **Do we have enough shippers tomorrow?** Which hubs are short, tight or fine, and by how many.
3. **Why do we keep running short?** Are new shippers leaving in their first 30 days, and what do our onboarding rules say?

## Run it

You need Python 3.9 or newer (standard library only: nothing to `pip install`) and [Ollama](https://ollama.com).

```bash
ollama pull qwen3:8b
python3 ask.py "Which hubs are short of shippers tomorrow?"
python3 ask.py --sql "What was our failed-delivery rate last week?"   # show the SQL behind each number
python3 ask.py --rules                           # the data-cleaning rules
python3 ask.py                                   # interactive
```

The database builds itself from `data/raw/` on first run; `python3 -m hubops.clean` rebuilds it and prints the cleaning log. The dataset's "today" is Monday 21 December 2026.

## Tests

```bash
python3 -m unittest discover -s tests            # no model needed
```

The data generator (`data/generate.py`) writes an answer key from the true events before it damages the exports. The tests check that the cleaning and the SQL tools recover the same numbers from the damaged files, and run the agent loop against a scripted fake model.

## Layout

```
ask.py                command line
hubops/clean.py       raw exports -> SQLite, cleaning rules, cleaning log
hubops/tools.py       the 4 tools and the schemas the model sees
hubops/agent.py       the agent loop and the number check
data/generate.py      synthetic data generator (fixed seed) and answer key
data/raw/             the damaged exports the agent reads
data/docs/            the (fictional) hub operations handbook
tests/                unit tests
```
