# Eval: qwen3:8b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **12/14 (86%)** |
| Right tool | 9/10 (90%) |
| Right arguments | 9/10 (90%) |
| Expected values in the answer | 10/11 (91%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.1 s / 10.4 s |
| Model calls per question, average | 3.1 |
| Tokens per question, average | 2,986 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 6.7 |  |
| H2 | yes | yes | yes | yes | yes | 5.1 |  |
| H3 | yes | yes | yes | yes | yes | 5.7 |  |
| H4 | yes | yes | yes | yes | yes | 5.6 |  |
| H5 | yes | yes | yes | yes | yes | 5.1 |  |
| H6 | yes | yes | yes | yes | yes | 4.4 |  |
| H7 | **no** | yes | yes | **no** | yes | 4.5 | hubs.0.required_shippers=23 |
| H8 | yes | yes | yes | yes | yes | 5.2 |  |
| H9 | yes | yes | yes | yes | yes | 1.9 |  |
| H10 | yes | - | - | yes | yes | 2.1 |  |
| H11 | yes | - | - | yes | yes | 2.2 |  |
| H12 | **no** | **no** | **no** | yes | yes | 2.7 |  |
| H13 | yes | - | - | yes | yes | 7.2 |  |
| H14 | yes | - | - | yes | yes | 10.4 |  |
