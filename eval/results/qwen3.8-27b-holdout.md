# Eval: qwen3.8:27b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `ef3b0b3a`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **14/14 (100%)** |
| Right tool | 10/10 (100%) |
| Right arguments | 10/10 (100%) |
| Expected values in the answer | 11/11 (100%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 13.2 s / 37.7 s |
| Model calls per question, average | 2.9 |
| Tokens per question, average | 3,726 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 15.7 |  |
| H2 | yes | yes | yes | yes | yes | 12.9 |  |
| H3 | yes | yes | yes | yes | yes | 31.4 |  |
| H4 | yes | yes | yes | yes | yes | 14.0 |  |
| H5 | yes | yes | yes | yes | yes | 15.1 |  |
| H6 | yes | yes | yes | yes | yes | 8.3 |  |
| H7 | yes | yes | yes | yes | yes | 13.4 |  |
| H8 | yes | yes | yes | yes | yes | 7.7 |  |
| H9 | yes | yes | yes | yes | yes | 5.8 |  |
| H10 | yes | - | - | yes | yes | 3.7 |  |
| H11 | yes | - | - | yes | yes | 12.5 |  |
| H12 | yes | yes | yes | yes | yes | 8.1 |  |
| H13 | yes | - | - | yes | yes | 23.0 |  |
| H14 | yes | - | - | yes | yes | 37.7 |  |
