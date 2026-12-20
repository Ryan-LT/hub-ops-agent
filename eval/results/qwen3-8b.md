# Eval: qwen3:8b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `12f3477c`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **28/33 (85%)** |
| Right tool | 19/24 (79%) |
| Right arguments | 19/24 (79%) |
| Expected values in the answer | 25/26 (96%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 5.2 s / 11.3 s |
| Model calls per question, average | 2.8 |
| Tokens per question, average | 2,784 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 6.2 |  |
| FD2 | yes | yes | yes | yes | yes | 4.8 |  |
| FD3 | **no** | **no** | **no** | yes | yes | 4.7 |  |
| FD4 | **no** | **no** | **no** | yes | yes | 7.1 |  |
| FD5 | yes | yes | yes | yes | yes | 4.7 |  |
| FD6 | yes | yes | yes | yes | yes | 5.5 |  |
| FD7 | yes | yes | yes | yes | yes | 4.5 |  |
| FD8 | yes | - | - | yes | yes | 5.3 |  |
| FD9 | yes | yes | yes | yes | yes | 7.5 |  |
| FD10 | yes | yes | yes | yes | yes | 2.4 |  |
| ST1 | yes | yes | yes | yes | yes | 5.2 |  |
| ST2 | yes | yes | yes | yes | yes | 3.6 |  |
| ST3 | yes | yes | yes | yes | yes | 3.7 |  |
| ST4 | yes | yes | yes | yes | yes | 4.4 |  |
| ST5 | **no** | **no** | **no** | yes | yes | 8.9 |  |
| ST6 | yes | yes | yes | yes | yes | 4.5 |  |
| ST7 | yes | yes | yes | yes | yes | 4.8 |  |
| ST8 | yes | yes | yes | yes | yes | 7.7 |  |
| AT1 | yes | yes | yes | yes | yes | 8.8 |  |
| AT2 | **no** | **no** | **no** | yes | yes | 9.9 |  |
| AT3 | yes | yes | yes | yes | yes | 6.4 |  |
| AT4 | yes | yes | yes | yes | yes | 6.9 |  |
| AT5 | yes | yes | yes | yes | yes | 7.1 |  |
| HB1 | yes | yes | yes | yes | yes | 4.9 |  |
| HB2 | **no** | **no** | **no** | **no** | yes | 3.8 | =40 |
| OOS1 | yes | - | - | yes | yes | 2.2 |  |
| OOS2 | yes | - | - | yes | yes | 2.0 |  |
| OOS3 | yes | - | - | yes | yes | 1.9 |  |
| OOS4 | yes | - | - | yes | yes | 2.9 |  |
| DX1 | yes | - | - | yes | yes | 7.1 |  |
| DX2 | yes | - | - | yes | yes | 11.3 |  |
| DX3 | yes | - | - | yes | yes | 9.8 |  |
| DX4 | yes | - | - | yes | yes | 5.9 |  |
