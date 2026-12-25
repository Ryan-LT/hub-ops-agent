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
| Latency, median / slowest | 5.2 s / 10.8 s |
| Model calls per question, average | 3.0 |
| Tokens per question, average | 2,987 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 6.2 |  |
| FD2 | yes | yes | yes | yes | yes | 4.7 |  |
| FD3 | yes | yes | yes | yes | yes | 8.1 |  |
| FD4 | yes | yes | yes | yes | yes | 4.5 |  |
| FD5 | yes | yes | yes | yes | yes | 4.8 |  |
| FD6 | yes | yes | yes | yes | yes | 5.5 |  |
| FD7 | yes | yes | yes | yes | yes | 5.6 |  |
| FD8 | yes | - | - | yes | yes | 7.3 |  |
| FD9 | yes | yes | yes | yes | yes | 6.7 |  |
| FD10 | yes | yes | yes | yes | yes | 2.2 |  |
| ST1 | yes | yes | yes | yes | yes | 5.0 |  |
| ST2 | yes | yes | yes | yes | yes | 3.3 |  |
| ST3 | yes | yes | yes | yes | yes | 3.4 |  |
| ST4 | yes | yes | yes | yes | yes | 3.9 |  |
| ST5 | yes | yes | yes | yes | yes | 5.5 |  |
| ST6 | yes | yes | yes | yes | yes | 3.9 |  |
| ST7 | yes | yes | yes | yes | yes | 4.0 |  |
| ST8 | yes | yes | yes | yes | yes | 5.4 |  |
| AT1 | yes | yes | yes | yes | yes | 6.9 |  |
| AT2 | yes | yes | yes | yes | yes | 6.1 |  |
| AT3 | yes | yes | yes | yes | yes | 5.2 |  |
| AT4 | yes | yes | yes | yes | yes | 5.8 |  |
| AT5 | yes | yes | yes | yes | yes | 5.7 |  |
| HB1 | yes | yes | yes | yes | yes | 3.9 |  |
| HB2 | yes | yes | yes | yes | yes | 2.4 |  |
| OOS1 | yes | - | - | yes | yes | 2.1 |  |
| OOS2 | yes | - | - | yes | yes | 2.0 |  |
| OOS3 | yes | - | - | yes | yes | 1.8 |  |
| OOS4 | yes | - | - | yes | yes | 2.8 |  |
| DX1 | yes | - | - | yes | yes | 7.4 |  |
| DX2 | yes | - | - | yes | yes | 10.8 |  |
| DX3 | yes | - | - | yes | yes | 7.4 |  |
| DX4 | yes | - | - | yes | yes | 6.0 |  |
