# Eval: qwen3:8b

Golden set: 29 questions (22 answerable, 7 where the right answer is to refuse). Prompt version `583d71c8`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **26/29 (90%)** |
| Right tool | 23/25 (92%) |
| Right arguments | 22/25 (88%) |
| Expected values in the answer | 20/22 (91%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 27/29 (93%) |
| Latency, median / slowest | 5.1 s / 14.8 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 2,699 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 9.4 |  |
| FD2 | yes | yes | yes | yes | yes | 5.1 |  |
| FD3 | **no** | yes | **no** | yes | **no** | 14.8 |  |
| FD4 | yes | yes | yes | yes | yes | 6.1 |  |
| FD5 | yes | yes | yes | yes | yes | 4.5 |  |
| FD6 | yes | yes | yes | yes | yes | 5.8 |  |
| FD7 | yes | yes | yes | yes | yes | 4.1 |  |
| FD8 | yes | yes | yes | yes | yes | 7.2 |  |
| FD9 | yes | yes | yes | yes | yes | 8.3 |  |
| FD10 | yes | yes | yes | yes | yes | 2.6 |  |
| ST1 | yes | yes | yes | yes | yes | 6.1 |  |
| ST2 | yes | yes | yes | yes | yes | 4.3 |  |
| ST3 | yes | yes | yes | yes | yes | 4.3 |  |
| ST4 | yes | yes | yes | yes | yes | 5.1 |  |
| ST5 | yes | yes | yes | yes | yes | 8.4 |  |
| ST6 | yes | yes | yes | yes | yes | 4.4 |  |
| ST7 | **no** | **no** | **no** | **no** | yes | 2.1 | hubs.0.forecast_parcels=885 |
| ST8 | yes | yes | yes | yes | yes | 7.4 |  |
| AT1 | yes | yes | yes | yes | yes | 7.7 |  |
| AT2 | yes | yes | yes | yes | yes | 8.8 |  |
| AT3 | yes | yes | yes | yes | yes | 7.4 |  |
| AT4 | yes | yes | yes | yes | yes | 7.7 |  |
| AT5 | yes | yes | yes | yes | yes | 7.7 |  |
| HB1 | yes | yes | yes | yes | yes | 4.4 |  |
| HB2 | **no** | **no** | **no** | **no** | **no** | 4.0 | =40=40 |
| OOS1 | yes | - | - | yes | yes | 1.9 |  |
| OOS2 | yes | - | - | yes | yes | 1.8 |  |
| OOS3 | yes | - | - | yes | yes | 1.8 |  |
| OOS4 | yes | - | - | yes | yes | 1.9 |  |
