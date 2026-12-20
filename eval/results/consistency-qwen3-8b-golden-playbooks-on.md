# Eval: qwen3:8b on the golden set, 10 runs

Golden set: 4 questions (4 answerable, 0 where the right answer is to refuse). Prompt version `ef3b0b3a`, data date 2026-12-21, temperature 0.6, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **39/40 (98%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 39/40 (98%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 40/40 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 95% |
| Latency, median / slowest | 7.8 s / 12.9 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 2,626 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| DX1 | 10/10 | 100% | 7.8 |  |
| DX2 | 10/10 | 100% | 11.9 |  |
| DX3 | 9/10 | 80% | 7.8 | facts.rate=18.9 |
| DX4 | 10/10 | 100% | 6.0 |  |
