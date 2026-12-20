# Eval: qwen3.8:27b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `12f3477c`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **14/14 (100%)** |
| Right tool | 10/10 (100%) |
| Right arguments | 10/10 (100%) |
| Expected values in the answer | 11/11 (100%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 12.1 s / 37.1 s |
| Model calls per question, average | 3.0 |
| Tokens per question, average | 3,885 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 14.7 |  |
| H2 | yes | yes | yes | yes | yes | 11.4 |  |
| H3 | yes | yes | yes | yes | yes | 27.5 |  |
| H4 | yes | yes | yes | yes | yes | 12.0 |  |
| H5 | yes | yes | yes | yes | yes | 12.2 |  |
| H6 | yes | yes | yes | yes | yes | 8.1 |  |
| H7 | yes | yes | yes | yes | yes | 13.4 |  |
| H8 | yes | yes | yes | yes | yes | 12.1 |  |
| H9 | yes | yes | yes | yes | yes | 6.3 |  |
| H10 | yes | - | - | yes | yes | 4.7 |  |
| H11 | yes | - | - | yes | yes | 15.8 |  |
| H12 | yes | yes | yes | yes | yes | 7.9 |  |
| H13 | yes | - | - | yes | yes | 37.1 |  |
| H14 | yes | - | - | yes | yes | 28.0 |  |
