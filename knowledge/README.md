# knowledge/: what an experienced hub manager knows, as data

The tools answer "what are the numbers". This folder holds what an experienced hub manager does with them:
which numbers to look at together, what they mean, and what to do next. It is kept apart from the code and
from the model so that an operations expert can read it, argue with it and change it.

| File | What it holds | Who should own it |
|---|---|---|
| `rules.json` | 9 rules. Each has the expert's own words (`expert_says`), a check code can evaluate (`when`), the finding shown to the user, the next step, a severity, and where the rule comes from | A senior hub manager, reviewed by the area manager |
| `playbooks.json` | Which tools to run in which order, and which rules to apply. `monday_review` runs `diagnose_hub` on every hub and ranks them | The operations lead |

`hubops/playbooks.py` runs them: it calls the tools, reads a fixed set of named facts from the results (`rate`,
`time_share_change`, `short_by`, `attrition_vs_company`…), applies the rules and ranks the findings. The model
only chooses a playbook, in one short call before anything else, and writes up what it returns. A playbook's
`use_when` is the only text the model reads to choose it: write it as the question a hub manager would ask.

## Why rules are data and checks are code

- **The model never decides whether a rule applies.** "Ran out of time rose by 13.6 points, so routes are
  overloaded" is a comparison, and comparisons are what small models get wrong. Code makes it, the same way
  every time.
- **The words stay human.** An expert edits `expert_says`, the threshold and the next step without touching
  Python. The checks use a tiny grammar (`short_by > 0`, `rate > target`); anything else fails at load.
- **Missing data is never guessed.** If a fact is missing (Binh Thanh has no forecast), the rules that need it are
  listed as not checked instead of firing or staying silent.
- **Every number in a finding is a fact from the data or a handbook constant.** The unit tests check this, and the
  agent's number check still runs on the final answer.

## Where each rule comes from

In a real engagement these come from interviews with hub managers and are checked against past weeks. Here the
data and the handbook are fictional, so each rule's `source` says honestly what it rests on: a handbook section,
or "assumption to confirm" for a threshold I chose (the 2-point rise in the rate, the 5-point rise in "ran out of
time", the 10-point attrition gap). Those are the first questions for the pilot's hub managers.

## Changing a rule

1. Edit the JSON. Keep `when` to `fact op number` or `fact op fact`.
2. `python3 -m unittest discover -s tests`: a typo fails here, and `test_playbooks.py` says which hub should get
   which finding on the demo data.
3. `python3 eval/run_eval.py` and `--set holdout`: a rule change can change answers, so it is re-qualified like
   any other change before it ships.

This follows the structure of Aitomatic's DANA architecture at a small scale: a knowledge store (the handbook and
`rules.json`), a program store of expert-written plans (`playbooks.json`), and a separate step that looks for a stored
plan before the model composes tools on its own (DANA's program search: finder first, creator if nothing fits).
