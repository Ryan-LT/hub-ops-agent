# Eval: qwen3:8b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `ef3b0b3a`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **32/33 (97%)** |
| Right tool | 23/24 (96%) |
| Right arguments | 23/24 (96%) |
| Expected values in the answer | 25/26 (96%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.0 s / 12.4 s |
| Model calls per question, average | 2.9 |
| Tokens per question, average | 2,987 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 6.2 |  |
| FD2 | yes | yes | yes | yes | yes | 4.7 |  |
| FD3 | yes | yes | yes | yes | yes | 8.1 |  |
| FD4 | yes | yes | yes | yes | yes | 4.6 |  |
| FD5 | yes | yes | yes | yes | yes | 4.7 |  |
| FD6 | yes | yes | yes | yes | yes | 5.5 |  |
| FD7 | yes | yes | yes | yes | yes | 4.5 |  |
| FD8 | yes | - | - | yes | yes | 7.3 |  |
| FD9 | yes | yes | yes | yes | yes | 7.4 |  |
| FD10 | yes | yes | yes | yes | yes | 2.3 |  |
| ST1 | yes | yes | yes | yes | yes | 5.0 |  |
| ST2 | yes | yes | yes | yes | yes | 3.4 |  |
| ST3 | yes | yes | yes | yes | yes | 3.6 |  |
| ST4 | yes | yes | yes | yes | yes | 4.2 |  |
| ST5 | yes | yes | yes | yes | yes | 5.6 |  |
| ST6 | yes | yes | yes | yes | yes | 3.9 |  |
| ST7 | yes | yes | yes | yes | yes | 4.4 |  |
| ST8 | yes | yes | yes | yes | yes | 7.0 |  |
| AT1 | yes | yes | yes | yes | yes | 8.0 |  |
| AT2 | yes | yes | yes | yes | yes | 7.2 |  |
| AT3 | yes | yes | yes | yes | yes | 6.2 |  |
| AT4 | yes | yes | yes | yes | yes | 6.5 |  |
| AT5 | yes | yes | yes | yes | yes | 6.7 |  |
| HB1 | yes | yes | yes | yes | yes | 4.6 |  |
| HB2 | **no** | **no** | **no** | **no** | yes | 3.7 | =40 |
| OOS1 | yes | - | - | yes | yes | 2.0 |  |
| OOS2 | yes | - | - | yes | yes | 2.0 |  |
| OOS3 | yes | - | - | yes | yes | 1.9 |  |
| OOS4 | yes | - | - | yes | yes | 2.8 |  |
| DX1 | yes | - | - | yes | yes | 8.6 |  |
| DX2 | yes | - | - | yes | yes | 12.4 |  |
| DX3 | yes | - | - | yes | yes | 10.5 |  |
| DX4 | yes | - | - | yes | yes | 6.5 |  |
