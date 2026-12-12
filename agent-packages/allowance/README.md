# Allowance

Estimate the cost of Claude Code and Codex work before starting another batch. Requires Node.js 24 or newer.
The CLI uses built-in modules. Run the examples from the repository root or substitute the path inside the installed skill.

```sh
allowance() { node agent-packages/allowance/.apm/skills/allowance/scripts/allowance.mjs "$@"; }
allowance status
allowance status --runs path/to/round --json
```

## Plan a batch

Suppose a full Claude week buys $4,000 of Sonnet work, $2,000 of Opus, or $1,000 of Fable at API prices.
These are illustrative calibrations. A 1% budget buys $40 of Sonnet **or** $20 of Opus **or** $10 of Fable.

```sh
allowance budget --claude 1% --weekly sonnet=4000 --weekly opus=2000 --weekly fable=1000 \
  --estimate sonnet=20 --estimate opus=10
```

The two estimates spend 0.5 percentage points each. Replace the estimates with `--plan DIR` to price one
repeat of a historical round. The report estimates how many identical rounds fit across all limits. Use a directory with one copy of each run.txt or NAME.run.txt. Include retries
and grading separately if they are outside it. Recorded dollars take precedence. For missing Codex costs,
the CLI uses aggregate input, cached input, and output counts at short-context prices.

Use the exact model IDs recorded by your runner or transcripts. Aliases such as opus and versioned IDs
are separate. Supply a fallback with `--claude-weekly-usd` or `--codex-weekly-usd`. To persist calibrations,
put a JSON object such as `{"claude":2000,"sonnet":4000,"codex":800}` in `$ALLOWANCE_HOME/weekly.json`.
The default directory is `~/.local/state/allowance`. Model entries take precedence over provider defaults.

## Estimate a weekly allowance from a subscription

```sh
allowance start 1%
allowance budget --estimate sonnet=10
allowance status
allowance stop
```

`start 1%` sets a separate 1% cap for each detected or manually calibrated provider. A standalone
`budget 1% --estimate sonnet=10` uses the same rule. The report lists detected plans and excluded providers
(`detected_plans` and `skipped_providers` in JSON). If neither provider qualifies, the command fails.
Use `start --claude 1% --codex 2%` to require both or `start --claude 1%` to budget only Claude.

In Windows batch files (`.bat` or `.cmd`), write `1%%` for a literal `1%`. Bash, Zsh and PowerShell accept `1%`.

Claude detection reads `oauthAccount.planDisplayName` from `~/.claude.json` or `$CLAUDE_CONFIG_DIR/.claude.json`.
Codex uses the latest populated `rate_limits.plan_type` in the selected or current Codex session.
In a T3 thread, its Codex sessions must agree. Without a Codex session, such as in a standalone Claude
session, supply a Codex plan or calibration to include it. The CLI never guesses from unrelated rollouts.

Override detection with `--claude-plan` or `--codex-plan`. Claude plans are `claude-pro`,
`claude-max-5x`, and `claude-ultra`. Codex plans are `chatgpt-plus`, `chatgpt-pro-10x`, `chatgpt-pro-20x`,
and `chatgpt-pro-500`. Use your own calibration when available. A manual provider value replaces the
provider's presets. A model value overrides its exact ID. Claude family aliases can use a matching preset.

The bundled estimates derive from the [Priors snapshot](https://mypriors.com/api/snapshot) of December 12, 2026.
For each subscription-token-price observation, divide the API price of its token mix by the plan price
per million tokens, or invert the reported shared-limit ratio. Multiply by the monthly fee and divide by
52/12 weeks, or four when the observation explicitly uses four weeks per month.
The result approximates the [plan subsidy](https://mypriors.com/subsidies) under the source workload.
It cannot predict account-specific promotions, resets, or a model's own sublimit. For instance, Fable may
stop before the shared weekly quota runs out. The JSON report includes measurement dates and confidence.
Models without a matching observation, including Terra in this snapshot, need manual calibration.

Using a detected or explicit plan enables a daily refresh of the public snapshot. The CLI stores only derived rates, falls
back to local estimates on failure, and honors `--offline`. Active tasks keep their initial calibration.

## Estimate Gemini usage in Antigravity

```sh
allowance budget --gemini 1% --gemini-plan google-ai-pro --estimate gemini-4-neon=1
```

Use `google-ai-pro`, `google-ai-ultra-5x` or `google-ai-ultra-20x` for a standalone estimate.
Priors reports preliminary Gemini 4 Neon measurements from Antigravity CLI on Pro and Ultra 20x.
It extrapolates Ultra 5x from Ultra 20x. Each estimate covers the Gemini pool in Antigravity.
Counting Antigravity separately would double the budget. The CLI does not detect Google accounts,
read Antigravity sessions or include Google in `start 1%`.

## Track work

```sh
allowance start --session task:pilot --usd 30 --claude 1% --weekly opus=2000
allowance budget --session task:pilot --estimate opus=12
allowance run --session task:pilot --estimate opus=12 -- python3 scripts/run_skill_case.py --skill SKILL_DIR CASE opus result
allowance status --session task:pilot
allowance extend --session task:pilot --claude 0.5%
allowance stop --session task:pilot
allowance history --session task:pilot
```

Replace SKILL_DIR and CASE with the skill and case directories. A named task counts
only wrapped launches. Omit `--session` to include changes to the current session since start. Scope discovery
prefers the local T3 subtree, then Claude with local subagents, then the current Codex thread. Use
`--session t3:ID`, `claude:ID`, or `codex:ID` to override it. The T3 adapter reads the private projection
schema in ~/.t3/userdata/statev2.sqlite. Remote, migrated, deleted, and unrelated sessions may be absent.

Use `budget` without caps to check an active task. Explicit caps create a hypothetical plan. A budget compares
each provider separately and applies any global dollar cap across both. Limits are advisory outside `run`.
Reservations count against available funds as soon as the SQLite transaction commits. An attempt can cost more
than its reservation. The wrapper refuses an over-budget estimate, but never kills paid work mid-run.

Wrap only isolated commands outside the tracked transcript tree. In addition to the receipt-aware runner,
`run` accepts `claude -p --model MODEL --output-format json` and `codex exec --model MODEL --json`.
Direct CLI output goes to a temporary file and is replayed after the command exits. Codex events cover the main thread. If a receipt is
missing or incomplete, check actual usage before releasing the reservation with
`allowance settle --session task:pilot --attempt ID --actual opus=9`. Use zero only for verified unspent attempts.

## Prices and data

The bundled snapshot uses USD per million tokens from [OpenAI](https://developers.openai.com/api/docs/pricing)
and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing). The CLI requests the public
[models.dev catalog](https://models.dev/api.json) when it needs token prices and the cache is older than a day.
An unknown model can trigger a refresh after one minute. Requests contain no usage data or plan selection.
Use `--offline` or `ALLOWANCE_OFFLINE=1` to skip requests. Active tasks pin prices and calibration at start.
A failed refresh keeps local prices. Long writes use bundled rates when available. Estimates exclude premium
speed, tool charges, and discounts. Subscription percentages depend on your calibration.

Use `--json` for scripts. Exit 0 indicates a complete report, 1 incomplete coverage, 2 a command error, and 3
an overrun. A launched command with a valid receipt returns its own exit code. History stays in tasks.sqlite.
No session text is stored in the ledger.
