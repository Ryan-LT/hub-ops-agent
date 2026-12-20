# Eval: qwen3:8b on the holdout set, 10 runs

Holdout set: 2 questions (2 answerable, 0 where the right answer is to refuse). Prompt version `12f3477c`, data date 2026-12-21, temperature 0.6, playbooks off.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **9/20 (45%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 9/20 (45%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 20/20 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 90% |
| Latency, median / slowest | 2.5 s / 8.1 s |
| Model calls per question, average | 2.5 |
| Tokens per question, average | 3,128 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| H13 | 0/10 | 100% | 2.0 | facts.time_share=44.7; facts.short_by=7 |
| H14 | 9/10 | 80% | 7.6 | =Thu Duc; hubs.0.facts.short_by=7 |
