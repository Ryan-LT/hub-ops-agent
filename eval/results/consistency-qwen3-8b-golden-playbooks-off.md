# Eval: qwen3:8b on the golden set, 10 runs

Golden set: 4 questions (4 answerable, 0 where the right answer is to refuse). Prompt version `70e1e202`, data date 2026-12-21, temperature 0.6, playbooks off.

| Metric | Result |
|---|---|
| **Passed (all checks below)** | **0/40 (0%)** |
| Right tool | n/a |
| Right arguments | n/a |
| Expected values in the answer | 0/40 (0%) |
| Refused when it should | n/a |
| Every number grounded in a tool result | 40/40 (100%) |
| Answers blocked by the number check (shown as 'can't verify') | 0 |
| Consistency (same verdict on every run) | 100% |
| Latency, median / slowest | 7.1 s / 8.7 s |
| Model calls per question, average | 2.2 |
| Tokens per question, average | 2,993 |

| Id | Runs passed | Consistency | Median seconds | Misses (runs) |
|---|---|---|---|---|
| DX1 | 0/10 | 100% | 7.7 | facts.short_by=7 |
| DX2 | 0/10 | 100% | 7.6 | =Thu Duc; hubs.0.facts.short_by=7; =15:00|=15h|=3 pm|=3pm |
| DX3 | 0/10 | 100% | 7.7 | facts.short_by=7 |
| DX4 | 0/10 | 100% | 5.0 | facts.rate=12.2; facts.no_reason_pct=6.9; facts.below_target_by=3 |
