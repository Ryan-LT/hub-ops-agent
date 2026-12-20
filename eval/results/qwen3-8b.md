# Eval: qwen3:8b on the golden set

Golden set: 29 questions (22 answerable, 7 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **28/29 (97%)** |
| Right tool | 24/25 (96%) |
| Right arguments | 24/25 (96%) |
| Expected values in the answer | 21/22 (95%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 29/29 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.2 s / 9.9 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 2,732 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 7.7 |  |
| FD2 | yes | yes | yes | yes | yes | 5.8 |  |
| FD3 | yes | yes | yes | yes | yes | 9.9 |  |
| FD4 | yes | yes | yes | yes | yes | 5.8 |  |
| FD5 | yes | yes | yes | yes | yes | 5.2 |  |
| FD6 | yes | yes | yes | yes | yes | 6.7 |  |
| FD7 | yes | yes | yes | yes | yes | 5.1 |  |
| FD8 | yes | yes | yes | yes | yes | 6.3 |  |
| FD9 | yes | yes | yes | yes | yes | 8.2 |  |
| FD10 | yes | yes | yes | yes | yes | 2.3 |  |
| ST1 | yes | yes | yes | yes | yes | 5.2 |  |
| ST2 | yes | yes | yes | yes | yes | 3.6 |  |
| ST3 | yes | yes | yes | yes | yes | 3.7 |  |
| ST4 | yes | yes | yes | yes | yes | 4.0 |  |
| ST5 | yes | yes | yes | yes | yes | 5.5 |  |
| ST6 | yes | yes | yes | yes | yes | 3.6 |  |
| ST7 | yes | yes | yes | yes | yes | 3.9 |  |
| ST8 | yes | yes | yes | yes | yes | 6.5 |  |
| AT1 | yes | yes | yes | yes | yes | 7.3 |  |
| AT2 | yes | yes | yes | yes | yes | 6.5 |  |
| AT3 | yes | yes | yes | yes | yes | 5.8 |  |
| AT4 | yes | yes | yes | yes | yes | 5.9 |  |
| AT5 | yes | yes | yes | yes | yes | 6.0 |  |
| HB1 | yes | yes | yes | yes | yes | 4.0 |  |
| HB2 | **no** | **no** | **no** | **no** | yes | 3.1 | =40=40 |
| OOS1 | yes | - | - | yes | yes | 1.7 |  |
| OOS2 | yes | - | - | yes | yes | 1.6 |  |
| OOS3 | yes | - | - | yes | yes | 1.4 |  |
| OOS4 | yes | - | - | yes | yes | 2.1 |  |
