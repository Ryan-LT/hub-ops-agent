# Eval: qwen3:8b on the holdout set, 10 runs

Holdout set: 2 questions (2 answerable, 0 where the right answer is to refuse). Prompt version `c42a1b79`, data date 2026-12-21, temperature 0.6, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **19/20 (95%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 19/20 (95%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 19/20 (95%) |
| Answers blocked by the number check (shown as 'can't verify') | 1 |
| Consistency (same verdict on every run) | 90% |
| Latency, median / slowest | 14.4 s / 22.3 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 4,036 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| H13 | 9/10 | 80% | 11.4 | facts.time_share=44.7; facts.short_by=7 |
| H14 | 10/10 | 100% | 15.4 |  |
