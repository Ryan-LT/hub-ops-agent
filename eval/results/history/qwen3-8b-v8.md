# Eval: qwen3:8b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `44fb055f`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **33/33 (100%)** |
| Right tool | 24/24 (100%) |
| Right arguments | 24/24 (100%) |
| Expected values in the answer | 26/26 (100%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.2 s / 13.6 s |
| Model calls per question, average | 3.0 |
| Tokens per question, average | 2,973 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 6.9 |  |
| FD2 | yes | yes | yes | yes | yes | 5.2 |  |
| FD3 | yes | yes | yes | yes | yes | 8.3 |  |
| FD4 | yes | yes | yes | yes | yes | 4.6 |  |
| FD5 | yes | yes | yes | yes | yes | 4.8 |  |
| FD6 | yes | yes | yes | yes | yes | 5.6 |  |
| FD7 | yes | yes | yes | yes | yes | 4.6 |  |
| FD8 | yes | - | - | yes | yes | 7.4 |  |
| FD9 | yes | yes | yes | yes | yes | 7.2 |  |
| FD10 | yes | yes | yes | yes | yes | 2.2 |  |
| ST1 | yes | yes | yes | yes | yes | 4.8 |  |
| ST2 | yes | yes | yes | yes | yes | 3.3 |  |
| ST3 | yes | yes | yes | yes | yes | 3.4 |  |
| ST4 | yes | yes | yes | yes | yes | 4.0 |  |
| ST5 | yes | yes | yes | yes | yes | 5.2 |  |
| ST6 | yes | yes | yes | yes | yes | 3.7 |  |
| ST7 | yes | yes | yes | yes | yes | 4.0 |  |
| ST8 | yes | yes | yes | yes | yes | 5.5 |  |
| AT1 | yes | yes | yes | yes | yes | 7.1 |  |
| AT2 | yes | yes | yes | yes | yes | 6.4 |  |
| AT3 | yes | yes | yes | yes | yes | 5.5 |  |
| AT4 | yes | yes | yes | yes | yes | 6.0 |  |
| AT5 | yes | yes | yes | yes | yes | 6.2 |  |
| HB1 | yes | yes | yes | yes | yes | 4.5 |  |
| HB2 | yes | yes | yes | yes | yes | 2.6 |  |
| OOS1 | yes | - | - | yes | yes | 2.2 |  |
| OOS2 | yes | - | - | yes | yes | 2.2 |  |
| OOS3 | yes | - | - | yes | yes | 2.0 |  |
| OOS4 | yes | - | - | yes | yes | 3.0 |  |
| DX1 | yes | - | - | yes | yes | 9.2 |  |
| DX2 | yes | - | - | yes | yes | 13.6 |  |
| DX3 | yes | - | - | yes | yes | 8.6 |  |
| DX4 | yes | - | - | yes | yes | 7.1 |  |
