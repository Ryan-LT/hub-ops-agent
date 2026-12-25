# Eval: qwen3.8:27b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **31/33 (94%)** |
| Right tool | 24/24 (100%) |
| Right arguments | 23/24 (96%) |
| Expected values in the answer | 24/26 (92%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 12.3 s / 32.8 s |
| Model calls per question, average | 2.9 |
| Tokens per question, average | 3,711 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | **no** | yes | yes | **no** | yes | 23.8 | failed_rate_pct=12.3 |
| FD2 | yes | yes | yes | yes | yes | 32.8 |  |
| FD3 | yes | yes | yes | yes | yes | 23.6 |  |
| FD4 | yes | yes | yes | yes | yes | 10.0 |  |
| FD5 | yes | yes | yes | yes | yes | 9.8 |  |
| FD6 | yes | yes | yes | yes | yes | 10.4 |  |
| FD7 | yes | yes | yes | yes | yes | 10.9 |  |
| FD8 | yes | - | - | yes | yes | 17.4 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 7.2 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 5.1 |  |
| ST1 | yes | yes | yes | yes | yes | 11.3 |  |
| ST2 | yes | yes | yes | yes | yes | 8.1 |  |
| ST3 | yes | yes | yes | yes | yes | 7.9 |  |
| ST4 | yes | yes | yes | yes | yes | 9.7 |  |
| ST5 | yes | yes | yes | yes | yes | 14.7 |  |
| ST6 | yes | yes | yes | yes | yes | 8.7 |  |
| ST7 | yes | yes | yes | yes | yes | 7.6 |  |
| ST8 | yes | yes | yes | yes | yes | 14.8 |  |
| AT1 | yes | yes | yes | yes | yes | 16.3 |  |
| AT2 | yes | yes | yes | yes | yes | 13.6 |  |
| AT3 | yes | yes | yes | yes | yes | 12.3 |  |
| AT4 | yes | yes | yes | yes | yes | 14.4 |  |
| AT5 | yes | yes | yes | yes | yes | 17.7 |  |
| HB1 | yes | yes | yes | yes | yes | 7.5 |  |
| HB2 | yes | yes | yes | yes | yes | 6.8 |  |
| OOS1 | yes | - | - | yes | yes | 16.9 |  |
| OOS2 | yes | - | - | yes | yes | 5.2 |  |
| OOS3 | yes | - | - | yes | yes | 14.3 |  |
| OOS4 | yes | - | - | yes | yes | 7.3 |  |
| DX1 | yes | - | - | yes | yes | 20.8 |  |
| DX2 | yes | - | - | yes | yes | 27.8 |  |
| DX3 | yes | - | - | yes | yes | 20.6 |  |
| DX4 | yes | - | - | yes | yes | 15.1 |  |
