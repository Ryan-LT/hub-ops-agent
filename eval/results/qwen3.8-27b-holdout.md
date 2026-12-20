# Eval: qwen3.8:27b on the holdout set

Holdout set: 12 questions (9 answerable, 3 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **12/12 (100%)** |
| Right tool | 10/10 (100%) |
| Right arguments | 10/10 (100%) |
| Expected values in the answer | 9/9 (100%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 12/12 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 12.9 s / 33.0 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 3,465 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 18.1 |  |
| H2 | yes | yes | yes | yes | yes | 13.7 |  |
| H3 | yes | yes | yes | yes | yes | 33.0 |  |
| H4 | yes | yes | yes | yes | yes | 12.9 |  |
| H5 | yes | yes | yes | yes | yes | 12.9 |  |
| H6 | yes | yes | yes | yes | yes | 8.9 |  |
| H7 | yes | yes | yes | yes | yes | 13.9 |  |
| H8 | yes | yes | yes | yes | yes | 12.6 |  |
| H9 | yes | yes | yes | yes | yes | 6.5 |  |
| H10 | yes | - | - | yes | yes | 3.7 |  |
| H11 | yes | - | - | yes | yes | 26.9 |  |
| H12 | yes | yes | yes | yes | yes | 7.7 |  |
