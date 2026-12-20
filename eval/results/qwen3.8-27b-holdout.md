# Eval: qwen3.8:27b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `c42a1b79`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **14/14 (100%)** |
| Right tool | 10/10 (100%) |
| Right arguments | 10/10 (100%) |
| Expected values in the answer | 11/11 (100%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 25.3 s / 39.9 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 4,012 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 29.8 |  |
| H2 | yes | yes | yes | yes | yes | 25.5 |  |
| H3 | yes | yes | yes | yes | yes | 33.2 |  |
| H4 | yes | yes | yes | yes | yes | 25.1 |  |
| H5 | yes | yes | yes | yes | yes | 21.8 |  |
| H6 | yes | yes | yes | yes | yes | 7.9 |  |
| H7 | yes | yes | yes | yes | yes | 27.1 |  |
| H8 | yes | yes | yes | yes | yes | 11.9 |  |
| H9 | yes | yes | yes | yes | yes | 17.3 |  |
| H10 | yes | - | - | yes | yes | 3.4 |  |
| H11 | yes | - | - | yes | yes | 28.0 |  |
| H12 | yes | yes | yes | yes | yes | 5.2 |  |
| H13 | yes | - | - | yes | yes | 28.5 |  |
| H14 | yes | - | - | yes | yes | 39.9 |  |
