# Eval: qwen3:8b on the holdout set, 10 runs

Holdout set: 2 questions (2 answerable, 0 where the right answer is to refuse). Prompt version `c42a1b79`, data date 2026-12-21, temperature 0.6, playbooks off.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **10/20 (50%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 10/20 (50%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 20/20 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 100% |
| Latency, median / slowest | 5.0 s / 9.9 s |
| Model calls per question, average | 2.5 |
| Tokens per question, average | 3,093 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| H13 | 0/10 | 100% | 2.3 | facts.time_share=44.7; facts.short_by=7 |
| H14 | 10/10 | 100% | 8.6 |  |
