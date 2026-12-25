# Eval: qwen3:8b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `44fb055f`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **12/14 (86%)** |
| Right tool | 9/10 (90%) |
| Right arguments | 9/10 (90%) |
| Expected values in the answer | 10/11 (91%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.6 s / 11.1 s |
| Model calls per question, average | 3.1 |
| Tokens per question, average | 2,972 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 8.0 |  |
| H2 | yes | yes | yes | yes | yes | 5.5 |  |
| H3 | yes | yes | yes | yes | yes | 6.8 |  |
| H4 | yes | yes | yes | yes | yes | 6.5 |  |
| H5 | yes | yes | yes | yes | yes | 5.4 |  |
| H6 | yes | yes | yes | yes | yes | 5.7 |  |
| H7 | **no** | yes | yes | **no** | yes | 5.2 | hubs.0.required_shippers=23 |
| H8 | yes | yes | yes | yes | yes | 6.0 |  |
| H9 | yes | yes | yes | yes | yes | 2.1 |  |
| H10 | yes | - | - | yes | yes | 2.4 |  |
| H11 | yes | - | - | yes | yes | 2.7 |  |
| H12 | **no** | **no** | **no** | yes | yes | 3.5 |  |
| H13 | yes | - | - | yes | yes | 8.3 |  |
| H14 | yes | - | - | yes | yes | 11.1 |  |
