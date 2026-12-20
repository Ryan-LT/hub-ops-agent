# Eval: qwen3.8:27b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `12f3477c`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **30/33 (91%)** |
| Right tool | 23/24 (96%) |
| Right arguments | 22/24 (92%) |
| Expected values in the answer | 24/26 (92%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 14.3 s / 52.8 s |
| Model calls per question, average | 3.1 |
| Tokens per question, average | 4,221 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | **no** | yes | yes | **no** | yes | 32.1 | failed_rate_pct=12.3 |
| FD2 | yes | yes | yes | yes | yes | 35.0 |  |
| FD3 | **no** | **no** | **no** | yes | yes | 22.1 |  |
| FD4 | yes | yes | yes | yes | yes | 11.4 |  |
| FD5 | yes | yes | yes | yes | yes | 10.6 |  |
| FD6 | yes | yes | yes | yes | yes | 11.9 |  |
| FD7 | yes | yes | yes | yes | yes | 11.2 |  |
| FD8 | yes | - | - | yes | yes | 36.0 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 8.5 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 6.1 |  |
| ST1 | yes | yes | yes | yes | yes | 12.7 |  |
| ST2 | yes | yes | yes | yes | yes | 8.9 |  |
| ST3 | yes | yes | yes | yes | yes | 52.8 |  |
| ST4 | yes | yes | yes | yes | yes | 8.1 |  |
| ST5 | yes | yes | yes | yes | yes | 17.8 |  |
| ST6 | yes | yes | yes | yes | yes | 8.5 |  |
| ST7 | yes | yes | yes | yes | yes | 9.0 |  |
| ST8 | yes | yes | yes | yes | yes | 15.0 |  |
| AT1 | yes | yes | yes | yes | yes | 16.2 |  |
| AT2 | yes | yes | yes | yes | yes | 14.3 |  |
| AT3 | yes | yes | yes | yes | yes | 12.6 |  |
| AT4 | yes | yes | yes | yes | yes | 17.2 |  |
| AT5 | yes | yes | yes | yes | yes | 16.2 |  |
| HB1 | yes | yes | yes | yes | yes | 6.3 |  |
| HB2 | yes | yes | yes | yes | yes | 5.8 |  |
| OOS1 | yes | - | - | yes | yes | 15.6 |  |
| OOS2 | yes | - | - | yes | yes | 5.7 |  |
| OOS3 | yes | - | - | yes | yes | 14.6 |  |
| OOS4 | yes | - | - | yes | yes | 7.9 |  |
| DX1 | yes | - | - | yes | yes | 35.0 |  |
| DX2 | yes | - | - | yes | yes | 24.8 |  |
| DX3 | yes | - | - | yes | yes | 18.6 |  |
| DX4 | yes | - | - | yes | yes | 32.9 |  |
