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
| Latency, median / slowest | 14.6 s / 51.6 s |
| Model calls per question, average | 3.1 |
| Tokens per question, average | 4,229 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | **no** | yes | yes | **no** | yes | 39.1 | failed_rate_pct=12.3 |
| FD2 | yes | yes | yes | yes | yes | 42.6 |  |
| FD3 | yes | yes | yes | yes | yes | 32.3 |  |
| FD4 | yes | yes | yes | yes | yes | 13.1 |  |
| FD5 | yes | yes | yes | yes | yes | 12.6 |  |
| FD6 | yes | yes | yes | yes | yes | 12.6 |  |
| FD7 | yes | yes | yes | yes | yes | 13.7 |  |
| FD8 | yes | - | - | yes | yes | 22.0 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 7.9 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 5.5 |  |
| ST1 | yes | yes | yes | yes | yes | 11.5 |  |
| ST2 | yes | yes | yes | yes | yes | 8.8 |  |
| ST3 | yes | yes | yes | yes | yes | 51.6 |  |
| ST4 | yes | yes | yes | yes | yes | 7.0 |  |
| ST5 | yes | yes | yes | yes | yes | 18.9 |  |
| ST6 | yes | yes | yes | yes | yes | 8.8 |  |
| ST7 | yes | yes | yes | yes | yes | 9.9 |  |
| ST8 | yes | yes | yes | yes | yes | 16.6 |  |
| AT1 | yes | yes | yes | yes | yes | 18.0 |  |
| AT2 | yes | yes | yes | yes | yes | 15.0 |  |
| AT3 | yes | yes | yes | yes | yes | 14.5 |  |
| AT4 | yes | yes | yes | yes | yes | 14.6 |  |
| AT5 | yes | yes | yes | yes | yes | 17.8 |  |
| HB1 | yes | yes | yes | yes | yes | 6.2 |  |
| HB2 | yes | yes | yes | yes | yes | 5.8 |  |
| OOS1 | yes | - | - | yes | yes | 15.3 |  |
| OOS2 | yes | - | - | yes | yes | 5.9 |  |
| OOS3 | yes | - | - | yes | yes | 14.6 |  |
| OOS4 | yes | - | - | yes | yes | 8.3 |  |
| DX1 | yes | - | - | yes | yes | 17.1 |  |
| DX2 | yes | - | - | yes | yes | 28.6 |  |
| DX3 | yes | - | - | yes | yes | 19.7 |  |
| DX4 | yes | - | - | yes | yes | 36.9 |  |
