# Eval: qwen3.8:27b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `ef3b0b3a`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **31/33 (94%)** |
| Right tool | 24/24 (100%) |
| Right arguments | 23/24 (96%) |
| Expected values in the answer | 24/26 (92%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 13.8 s / 58.0 s |
| Model calls per question, average | 3.1 |
| Tokens per question, average | 4,221 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | **no** | yes | yes | **no** | yes | 35.5 | failed_rate_pct=12.3 |
| FD2 | yes | yes | yes | yes | yes | 39.4 |  |
| FD3 | yes | yes | yes | yes | yes | 31.7 |  |
| FD4 | yes | yes | yes | yes | yes | 12.3 |  |
| FD5 | yes | yes | yes | yes | yes | 11.5 |  |
| FD6 | yes | yes | yes | yes | yes | 12.6 |  |
| FD7 | yes | yes | yes | yes | yes | 12.1 |  |
| FD8 | yes | - | - | yes | yes | 22.3 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 8.5 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 6.5 |  |
| ST1 | yes | yes | yes | yes | yes | 13.5 |  |
| ST2 | yes | yes | yes | yes | yes | 10.9 |  |
| ST3 | yes | yes | yes | yes | yes | 58.0 |  |
| ST4 | yes | yes | yes | yes | yes | 8.8 |  |
| ST5 | yes | yes | yes | yes | yes | 19.8 |  |
| ST6 | yes | yes | yes | yes | yes | 9.0 |  |
| ST7 | yes | yes | yes | yes | yes | 9.4 |  |
| ST8 | yes | yes | yes | yes | yes | 15.8 |  |
| AT1 | yes | yes | yes | yes | yes | 18.2 |  |
| AT2 | yes | yes | yes | yes | yes | 13.8 |  |
| AT3 | yes | yes | yes | yes | yes | 13.7 |  |
| AT4 | yes | yes | yes | yes | yes | 17.8 |  |
| AT5 | yes | yes | yes | yes | yes | 16.7 |  |
| HB1 | yes | yes | yes | yes | yes | 6.9 |  |
| HB2 | yes | yes | yes | yes | yes | 5.8 |  |
| OOS1 | yes | - | - | yes | yes | 15.4 |  |
| OOS2 | yes | - | - | yes | yes | 7.2 |  |
| OOS3 | yes | - | - | yes | yes | 16.9 |  |
| OOS4 | yes | - | - | yes | yes | 9.4 |  |
| DX1 | yes | - | - | yes | yes | 20.6 |  |
| DX2 | yes | - | - | yes | yes | 34.5 |  |
| DX3 | yes | - | - | yes | yes | 22.1 |  |
| DX4 | yes | - | - | yes | yes | 38.9 |  |
