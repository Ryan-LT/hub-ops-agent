# Eval: qwen3:8b on the golden set, 10 runs

Golden set: 4 questions (4 answerable, 0 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0.6, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **40/40 (100%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 40/40 (100%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 40/40 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 100% |
| Latency, median / slowest | 9.7 s / 16.8 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 2,783 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| DX1 | 10/10 | 100% | 9.2 |  |
| DX2 | 10/10 | 100% | 14.3 |  |
| DX3 | 10/10 | 100% | 9.2 |  |
| DX4 | 10/10 | 100% | 8.1 |  |
