# Eval: qwen3:8b on the holdout set

Holdout set: 12 questions (9 answerable, 3 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **8/12 (67%)** |
| Right tool | 9/10 (90%) |
| Right arguments | 9/10 (90%) |
| Expected values in the answer | 6/9 (67%) |
| Refused when it should | 3/3 (100%) |
| Every number grounded in a tool result | 9/12 (75%) |
| Answers blocked by the number check (shown as 'can't verify') | 3 |
| Latency, median / slowest | 4.5 s / 11.5 s |
| Model calls per question, average | 2.2 |
| Tokens per question, average | 2,830 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| H1 | **no** | yes | yes | **no** | **no** | 11.1 | by_hub.0.failed_rate_pct=18.9; by_hub.1.failed_rate_pct=12.2; by_hub.2.failed_rate_pct=10.4; by_hub.3.failed_rate_pct=9.2 |
| H2 | yes | yes | yes | yes | yes | 5.1 |  |
| H3 | yes | yes | yes | yes | yes | 5.9 |  |
| H4 | **no** | yes | yes | **no** | **no** | 11.5 | failed_rate_pct=12.2; previous_period.failed_rate_pct=12.5 |
| H5 | yes | yes | yes | yes | yes | 5.2 |  |
| H6 | yes | yes | yes | yes | yes | 4.1 |  |
| H7 | **no** | yes | yes | **no** | yes | 4.5 | hubs.0.required_shippers=23 |
| H8 | yes | yes | yes | yes | yes | 4.5 |  |
| H9 | yes | yes | yes | yes | yes | 1.6 |  |
| H10 | yes | - | - | yes | yes | 1.8 |  |
| H11 | yes | - | - | yes | yes | 1.9 |  |
| H12 | **no** | **no** | **no** | yes | **no** | 3.9 |  |
