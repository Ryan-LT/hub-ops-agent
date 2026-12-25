# Eval: qwen3:8b on the holdout set, 10 runs

Holdout set: 2 questions (2 answerable, 0 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0.6, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **20/20 (100%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 20/20 (100%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 20/20 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 100% |
| Latency, median / slowest | 10.8 s / 14.3 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 3,154 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| H13 | 10/10 | 100% | 8.8 |  |
| H14 | 10/10 | 100% | 12.9 |  |
