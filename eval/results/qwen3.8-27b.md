# Eval: qwen3.8:27b on the golden set

Golden set: 29 questions (22 answerable, 7 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **28/29 (97%)** |
| Right tool | 25/25 (100%) |
| Right arguments | 24/25 (96%) |
| Expected values in the answer | 21/22 (95%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 29/29 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 13.3 s / 116.6 s |
| Model calls per question, average | 2.2 |
| Tokens per question, average | 4,093 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 116.6 |  |
| FD2 | yes | yes | yes | yes | yes | 20.4 |  |
| FD3 | yes | yes | yes | yes | yes | 27.8 |  |
| FD4 | yes | yes | yes | yes | yes | 16.1 |  |
| FD5 | yes | yes | yes | yes | yes | 13.0 |  |
| FD6 | yes | yes | yes | yes | yes | 14.8 |  |
| FD7 | yes | yes | yes | yes | yes | 13.3 |  |
| FD8 | yes | yes | yes | yes | yes | 17.4 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 7.7 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 5.5 |  |
| ST1 | yes | yes | yes | yes | yes | 14.6 |  |
| ST2 | yes | yes | yes | yes | yes | 10.2 |  |
| ST3 | yes | yes | yes | yes | yes | 7.0 |  |
| ST4 | yes | yes | yes | yes | yes | 7.9 |  |
| ST5 | yes | yes | yes | yes | yes | 19.1 |  |
| ST6 | yes | yes | yes | yes | yes | 9.1 |  |
| ST7 | yes | yes | yes | yes | yes | 8.7 |  |
| ST8 | yes | yes | yes | yes | yes | 14.7 |  |
| AT1 | yes | yes | yes | yes | yes | 26.4 |  |
| AT2 | yes | yes | yes | yes | yes | 14.0 |  |
| AT3 | yes | yes | yes | yes | yes | 13.0 |  |
| AT4 | yes | yes | yes | yes | yes | 17.7 |  |
| AT5 | yes | yes | yes | yes | yes | 16.2 |  |
| HB1 | yes | yes | yes | yes | yes | 6.0 |  |
| HB2 | yes | yes | yes | yes | yes | 5.3 |  |
| OOS1 | yes | - | - | yes | yes | 13.0 |  |
| OOS2 | yes | - | - | yes | yes | 6.5 |  |
| OOS3 | yes | - | - | yes | yes | 16.0 |  |
| OOS4 | yes | - | - | yes | yes | 8.3 |  |
