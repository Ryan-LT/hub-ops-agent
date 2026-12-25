# Eval: qwen3:8b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **33/33 (100%)** |
| Right tool | 24/24 (100%) |
| Right arguments | 24/24 (100%) |
| Expected values in the answer | 26/26 (100%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.8 s / 15.2 s |
| Model calls per question, average | 3.0 |
| Tokens per question, average | 3,003 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 6.7 |  |
| FD2 | yes | yes | yes | yes | yes | 5.1 |  |
| FD3 | yes | yes | yes | yes | yes | 8.7 |  |
| FD4 | yes | yes | yes | yes | yes | 4.7 |  |
| FD5 | yes | yes | yes | yes | yes | 4.9 |  |
| FD6 | yes | yes | yes | yes | yes | 5.5 |  |
| FD7 | yes | yes | yes | yes | yes | 5.8 |  |
| FD8 | yes | - | - | yes | yes | 8.8 |  |
| FD9 | yes | yes | yes | yes | yes | 7.4 |  |
| FD10 | yes | yes | yes | yes | yes | 3.0 |  |
| ST1 | yes | yes | yes | yes | yes | 6.7 |  |
| ST2 | yes | yes | yes | yes | yes | 4.2 |  |
| ST3 | yes | yes | yes | yes | yes | 3.7 |  |
| ST4 | yes | yes | yes | yes | yes | 4.7 |  |
| ST5 | yes | yes | yes | yes | yes | 6.5 |  |
| ST6 | yes | yes | yes | yes | yes | 4.8 |  |
| ST7 | yes | yes | yes | yes | yes | 3.9 |  |
| ST8 | yes | yes | yes | yes | yes | 6.7 |  |
| AT1 | yes | yes | yes | yes | yes | 9.3 |  |
| AT2 | yes | yes | yes | yes | yes | 8.2 |  |
| AT3 | yes | yes | yes | yes | yes | 7.0 |  |
| AT4 | yes | yes | yes | yes | yes | 7.5 |  |
| AT5 | yes | yes | yes | yes | yes | 6.6 |  |
| HB1 | yes | yes | yes | yes | yes | 4.4 |  |
| HB2 | yes | yes | yes | yes | yes | 5.1 |  |
| OOS1 | yes | - | - | yes | yes | 2.3 |  |
| OOS2 | yes | - | - | yes | yes | 2.1 |  |
| OOS3 | yes | - | - | yes | yes | 1.9 |  |
| OOS4 | yes | - | - | yes | yes | 3.3 |  |
| DX1 | yes | - | - | yes | yes | 9.5 |  |
| DX2 | yes | - | - | yes | yes | 15.2 |  |
| DX3 | yes | - | - | yes | yes | 11.1 |  |
| DX4 | yes | - | - | yes | yes | 7.8 |  |
