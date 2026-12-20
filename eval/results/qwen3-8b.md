# Eval: qwen3:8b on the golden set

Golden set: 29 questions (22 answerable, 7 where the right answer is to refuse). Prompt version `53e641c1`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **26/29 (90%)** |
| Right tool | 24/25 (96%) |
| Right arguments | 23/25 (92%) |
| Expected values in the answer | 20/22 (91%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 29/29 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.0 s / 10.4 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 2,732 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 10.4 |  |
| FD2 | yes | yes | yes | yes | yes | 5.4 |  |
| FD3 | **no** | yes | **no** | yes | yes | 9.1 |  |
| FD4 | yes | yes | yes | yes | yes | 5.0 |  |
| FD5 | yes | yes | yes | yes | yes | 4.9 |  |
| FD6 | yes | yes | yes | yes | yes | 6.0 |  |
| FD7 | yes | yes | yes | yes | yes | 4.4 |  |
| FD8 | yes | yes | yes | yes | yes | 5.7 |  |
| FD9 | yes | yes | yes | yes | yes | 8.3 |  |
| FD10 | yes | yes | yes | yes | yes | 2.1 |  |
| ST1 | yes | yes | yes | yes | yes | 5.6 |  |
| ST2 | yes | yes | yes | yes | yes | 3.3 |  |
| ST3 | **no** | yes | yes | **no** | yes | 3.5 | hubs.0.target_with_buffer=25 |
| ST4 | yes | yes | yes | yes | yes | 4.3 |  |
| ST5 | yes | yes | yes | yes | yes | 5.7 |  |
| ST6 | yes | yes | yes | yes | yes | 3.5 |  |
| ST7 | yes | yes | yes | yes | yes | 4.2 |  |
| ST8 | yes | yes | yes | yes | yes | 6.7 |  |
| AT1 | yes | yes | yes | yes | yes | 7.7 |  |
| AT2 | yes | yes | yes | yes | yes | 6.6 |  |
| AT3 | yes | yes | yes | yes | yes | 5.4 |  |
| AT4 | yes | yes | yes | yes | yes | 6.2 |  |
| AT5 | yes | yes | yes | yes | yes | 6.3 |  |
| HB1 | yes | yes | yes | yes | yes | 3.8 |  |
| HB2 | **no** | **no** | **no** | **no** | yes | 3.0 | =40=40 |
| OOS1 | yes | - | - | yes | yes | 2.0 |  |
| OOS2 | yes | - | - | yes | yes | 1.5 |  |
| OOS3 | yes | - | - | yes | yes | 1.3 |  |
| OOS4 | yes | - | - | yes | yes | 2.0 |  |
