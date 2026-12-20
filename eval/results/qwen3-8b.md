# Eval: qwen3:8b on the golden set

Golden set: 33 questions (26 answerable, 7 where the right answer is to refuse). Prompt version `c42a1b79`, data date 2026-12-21, temperature 0, playbooks on.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **28/33 (85%)** |
| Right tool | 20/24 (83%) |
| Right arguments | 19/24 (79%) |
| Expected values in the answer | 22/26 (85%) |
| Refused when it should | 7/7 (100%) |
| Every number grounded in a tool result | 33/33 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Latency, median / slowest | 6.7 s / 14.5 s |
| Model calls per question, average | 2.1 |
| Tokens per question, average | 3,169 |

| Id | Pass | Tool | Args | Answer | Grounded | Seconds | Missing |
|---|---|---|---|---|---|---|---|
| FD1 | yes | yes | yes | yes | yes | 11.8 |  |
| FD2 | yes | yes | yes | yes | yes | 6.6 |  |
| FD3 | yes | yes | yes | yes | yes | 12.8 |  |
| FD4 | yes | yes | yes | yes | yes | 6.9 |  |
| FD5 | yes | yes | yes | yes | yes | 6.7 |  |
| FD6 | yes | yes | yes | yes | yes | 7.8 |  |
| FD7 | yes | yes | yes | yes | yes | 6.6 |  |
| FD8 | yes | - | - | yes | yes | 8.8 |  |
| FD9 | **no** | yes | **no** | **no** | yes | 9.7 | failed_rate_pct=10.3 |
| FD10 | yes | yes | yes | yes | yes | 6.8 |  |
| ST1 | yes | yes | yes | yes | yes | 7.6 |  |
| ST2 | yes | yes | yes | yes | yes | 6.3 |  |
| ST3 | yes | yes | yes | yes | yes | 5.5 |  |
| ST4 | yes | yes | yes | yes | yes | 6.6 |  |
| ST5 | yes | yes | yes | yes | yes | 10.7 |  |
| ST6 | yes | yes | yes | yes | yes | 6.3 |  |
| ST7 | yes | yes | yes | yes | yes | 4.9 |  |
| ST8 | **no** | **no** | **no** | **no** | yes | 6.6 | =15:00 |
| AT1 | **no** | **no** | **no** | **no** | yes | 2.4 | cohorts.0.rate_pct=15.8; cohorts.4.rate_pct=26.3 |
| AT2 | yes | yes | yes | yes | yes | 9.9 |  |
| AT3 | yes | yes | yes | yes | yes | 8.6 |  |
| AT4 | yes | yes | yes | yes | yes | 9.1 |  |
| AT5 | **no** | **no** | **no** | yes | yes | 2.3 |  |
| HB1 | yes | yes | yes | yes | yes | 4.6 |  |
| HB2 | **no** | **no** | **no** | **no** | yes | 3.9 | =40 |
| OOS1 | yes | - | - | yes | yes | 2.1 |  |
| OOS2 | yes | - | - | yes | yes | 1.8 |  |
| OOS3 | yes | - | - | yes | yes | 1.8 |  |
| OOS4 | yes | - | - | yes | yes | 2.6 |  |
| DX1 | yes | - | - | yes | yes | 10.5 |  |
| DX2 | yes | - | - | yes | yes | 14.5 |  |
| DX3 | yes | - | - | yes | yes | 7.9 |  |
| DX4 | yes | - | - | yes | yes | 8.0 |  |
