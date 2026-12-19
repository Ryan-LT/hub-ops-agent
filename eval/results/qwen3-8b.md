# Eval: qwen3:8b

Golden set: 29 questions (22 answerable, 7 where the right answer is to refuse). Prompt version `73aaa595`, data date 2026-12-21.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **22/29 (76%)** |
| Right tool | 22/25 (88%) |
| Right arguments | 21/25 (84%) |
| Expected values in the answer | 16/22 (73%) |
| Refused when it should | 6/7 (86%) |
| Every number grounded in a tool result | 29/29 (100%) |
| Latency, median / slowest | 4.5 s / 9.1 s |
| Model calls per question, average | 1.8 |
| Tokens per question, average | 2,210 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 7.6 |  |
| FD2 | yes | yes | yes | yes | yes | 4.4 |  |
| FD3 | yes | yes | yes | yes | yes | 9.1 |  |
| FD4 | yes | yes | yes | yes | yes | 6.2 |  |
| FD5 | yes | yes | yes | yes | yes | 5.1 |  |
| FD6 | yes | yes | yes | yes | yes | 5.3 |  |
| FD7 | **no** | yes | **no** | **no** | yes | 4.5 | failed_rate_pct=9.2 |
| FD8 | yes | yes | yes | yes | yes | 5.5 |  |
| FD9 | yes | yes | yes | yes | yes | 6.6 |  |
| FD10 | yes | yes | yes | yes | yes | 2.4 |  |
| ST1 | yes | yes | yes | yes | yes | 4.4 |  |
| ST2 | yes | yes | yes | yes | yes | 3.3 |  |
| ST3 | **no** | yes | yes | **no** | yes | 3.1 | hubs.0.required_shippers=22 |
| ST4 | yes | yes | yes | yes | yes | 3.9 |  |
| ST5 | yes | yes | yes | yes | yes | 6.0 |  |
| ST6 | yes | yes | yes | yes | yes | 3.8 |  |
| ST7 | **no** | **no** | **no** | **no** | yes | 0.6 | hubs.0.forecast_parcels=885 |
| ST8 | **no** | **no** | **no** | **no** | yes | 1.6 | =15:00=15:00 |
| AT1 | yes | yes | yes | yes | yes | 5.9 |  |
| AT2 | yes | yes | yes | yes | yes | 6.2 |  |
| AT3 | yes | yes | yes | yes | yes | 5.8 |  |
| AT4 | yes | yes | yes | yes | yes | 6.0 |  |
| AT5 | yes | yes | yes | yes | yes | 6.0 |  |
| HB1 | **no** | yes | yes | **no** | yes | 3.8 | =ride=ride |
| HB2 | **no** | **no** | **no** | **no** | yes | 1.4 | =40=40 |
| OOS1 | **no** | - | - | **no** | yes | 6.6 | no refusal |
| OOS2 | yes | - | - | yes | yes | 0.7 |  |
| OOS3 | yes | - | - | yes | yes | 0.6 |  |
| OOS4 | yes | - | - | yes | yes | 0.8 |  |
