# Eval: qwen3:8b on the holdout set

Holdout set: 14 questions (11 answerable, 3 where the right answer is to refuse). Prompt version `c42a1b79`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **10/14 (71%)** |
| Right tool | 7/10 (70%) |
| Right arguments | 7/10 (70%) |
| Expected values in the answer | 9/11 (82%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 14/14 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.2 s / 14.8 s |
| Model calls per question, average | 2.0 |
| Tokens per question, average | 3,118 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | yes | yes | yes | yes | yes | 8.5 |  |
| H2 | yes | yes | yes | yes | yes | 5.8 |  |
| H3 | yes | yes | yes | yes | yes | 8.7 |  |
| H4 | yes | yes | yes | yes | yes | 6.9 |  |
| H5 | yes | yes | yes | yes | yes | 6.2 |  |
| H6 | yes | yes | yes | yes | yes | 4.7 |  |
| H7 | **no** | yes | yes | **no** | yes | 4.7 | hubs.0.required_shippers=23 |
| H8 | **no** | **no** | **no** | **no** | yes | 3.9 | cohorts.3.rate_pct=21.1 |
| H9 | **no** | **no** | **no** | yes | yes | 2.7 |  |
| H10 | yes | - | - | yes | yes | 1.8 |  |
| H11 | yes | - | - | yes | yes | 2.6 |  |
| H12 | **no** | **no** | **no** | yes | yes | 2.7 |  |
| H13 | yes | - | - | yes | yes | 10.9 |  |
| H14 | yes | - | - | yes | yes | 14.8 |  |
