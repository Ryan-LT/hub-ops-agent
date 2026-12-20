# Eval: qwen3:8b on the golden set, 10 runs

Golden set: 4 questions (4 answerable, 0 where the right answer is to refuse). Prompt version `12f3477c`, data date 2026-12-21, temperature 0.6, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **32/40 (80%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 32/40 (80%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 36/40 (90%) |
| Answers blocked by the number check (shown as 'can't verify') | 4 |
| Consistency (same verdict on every run) | 60% |
| Latency, median / slowest | 6.8 s / 15.5 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 2,494 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| DX1 | 7/10 | 40% | 6.4 | facts.rate=18.9; facts.time_share=44.7; facts.short_by=7; =out of time |
| DX2 | 10/10 | 100% | 10.4 |  |
| DX3 | 5/10 | 0% | 6.9 | facts.short_by=7 |
| DX4 | 10/10 | 100% | 5.6 |  |
