# Eval: qwen3.8:27b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **14/14 (100%)** |
| Right tool | 10/10 (100%) |
| Right arguments | 10/10 (100%) |
| Expected values in the answer | 11/11 (100%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 22.8 s / 43.0 s |
| Model calls per question, average | 2.9 |
| Tokens per question, average | 3,772 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 34.6 |  |
| H2 | yes | yes | yes | yes | yes | 30.9 |  |
| H3 | yes | yes | yes | yes | yes | 43.0 |  |
| H4 | yes | yes | yes | yes | yes | 15.3 |  |
| H5 | yes | yes | yes | yes | yes | 14.5 |  |
| H6 | yes | yes | yes | yes | yes | 10.2 |  |
| H7 | yes | yes | yes | yes | yes | 13.6 |  |
| H8 | yes | yes | yes | yes | yes | 17.4 |  |
| H9 | yes | yes | yes | yes | yes | 21.6 |  |
| H10 | yes | - | - | yes | yes | 21.5 |  |
| H11 | yes | - | - | yes | yes | 38.3 |  |
| H12 | yes | yes | yes | yes | yes | 24.0 |  |
| H13 | yes | - | - | yes | yes | 30.3 |  |
| H14 | yes | - | - | yes | yes | 33.0 |  |
