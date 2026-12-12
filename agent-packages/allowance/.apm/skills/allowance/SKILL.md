---
name: allowance
description: Check Claude Code or Codex spending and whether the next batch fits the user's budget.
---

Run `node <skill-dir>/scripts/allowance.mjs` with Node.js 24+. For a usage question, use `status` and report
API-equivalent cost and any gaps. Use `--offline` to skip network requests.

For budgeted work, keep the same session throughout.

1. For a percentage without a provider, use `start P%` (e.g. `start 1%`) and report which providers it covers.
   For provider or dollar caps, use the requested limits, e.g. `start --claude 1% --codex 2%` or `start --usd 30`.
2. Before spending, check `budget --plan DIR` on a comparable round or repeat `--estimate MODEL=USD`.
   Include grading and retries when applicable. Model balances are alternatives. If the plan exceeds a cap
   or usage is incomplete, pause and report the gap. Suggest a smaller batch if it fits.
3. Reserve each isolated runner case with `run --estimate MODEL=USD -- python3 scripts/run_skill_case.py ...`.
   Keep budgets out of eval prompts. For unwrapped work, check `status` between batches.
4. Use `stop` to archive the final report. Only `extend` limits at the user's request.
