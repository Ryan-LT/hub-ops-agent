# Eval: qwen3:8b on the holdout set

Holdout set: 12 questions (9 answerable, 3 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **10/12 (83%)** |
| Right tool | 9/10 (90%) |
| Right arguments | 9/10 (90%) |
| Expected values in the answer | 8/9 (89%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 12/12 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 4.5 s / 6.1 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 2,604 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 6.1 |  |
| H2 | yes | yes | yes | yes | yes | 4.6 |  |
| H3 | yes | yes | yes | yes | yes | 4.9 |  |
| H4 | yes | yes | yes | yes | yes | 5.2 |  |
| H5 | yes | yes | yes | yes | yes | 4.7 |  |
| H6 | yes | yes | yes | yes | yes | 3.7 |  |
| H7 | **no** | yes | yes | **no** | yes | 4.5 | hubs.0.required_shippers=23 |
| H8 | yes | yes | yes | yes | yes | 5.1 |  |
| H9 | yes | yes | yes | yes | yes | 1.7 |  |
| H10 | yes | - | - | yes | yes | 1.6 |  |
| H11 | yes | - | - | yes | yes | 1.9 |  |
| H12 | **no** | **no** | **no** | yes | yes | 2.8 |  |
