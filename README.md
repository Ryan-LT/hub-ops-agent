# Hub Ops Agent

A small AI agent that answers a last-mile delivery company's daily operations questions from messy data, runs on a local open-weight model, and shows where every number comes from.

Everything here is fictional: the company, the people and the data are synthetic.

## The questions

A hub manager's Monday, in English or Vietnamese:

1. **How did we do last week?** Failed-delivery rate, change, worst hub, and why deliveries failed.
2. **Do we have enough shippers tomorrow?** Which hubs are short, tight or fine, and by how many.
3. **Why do we keep running short?** Are new shippers leaving in their first 30 days, and what do our onboarding rules say?

## Plan

- Synthetic exports with the problems real ones have (duplicates, mixed formats, conflicting sources, gaps), plus an answer key to test against.
- Clean them into SQLite with explicit rules that flag bad rows instead of guessing.
- A few fixed, tested tools. The model picks the tool; code computes every number.
- A local open-weight model through Ollama, so no data leaves the machine.
- A golden set to measure it, written before tuning.

Work in progress.
