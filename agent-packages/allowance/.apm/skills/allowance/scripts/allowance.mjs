#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { homedir } from 'node:os'
import { join, basename } from 'node:path'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { current, detectPlan, runs, transcripts } from './usage.mjs'
import { planRates } from './plans.mjs'
import { catalog } from './prices.mjs'
import { amount, estimates, evaluate, providerOf, summarize } from './budget.mjs'
import { ledger } from './ledger.mjs'
import { execute } from './run.mjs'

const help = `allowance status [--session provider:id | --runs DIR] [--usd N]
allowance budget [P% | --claude P% --codex P%] [--usd N] [--plan DIR] [--estimate MODEL=USD ...]
allowance budget --gemini P% --gemini-plan NAME --estimate gemini-4-neon=USD
allowance start P% (each detected or calibrated provider)
allowance start --claude P% | --codex P% | --usd N (combine limits as needed)
allowance extend --claude P% | --codex P% | --usd N
allowance run --estimate MODEL=USD -- python3 scripts/run_skill_case.py ...
allowance settle --attempt ID --actual MODEL=USD
allowance stop | history
Options: --claude-plan NAME, --codex-plan NAME, --weekly MODEL=USD (repeatable), --claude-weekly-usd N, --codex-weekly-usd N,
         --session t3:ID|claude:ID|codex:ID|task:NAME, --offline, --json`

const folder = process.env.ALLOWANCE_HOME || join(homedir(), '.local/state/allowance')
const money = (n) => (n == null ? 'unknown' : '$' + n.toFixed(4))
const percentage = (n) => (n == null ? 'unknown' : n.toFixed(4) + '%')

function display(result, json) {
  if (json) return console.log(JSON.stringify(result))
  for (const provider of result.skipped_providers ?? [])
    console.log(provider, 'excluded: no plan or calibration')
  for (const [provider, id] of Object.entries(result.detected_plans ?? {}))
    console.log(provider, 'detected plan:', id)
  for (const r of result.models)
    console.log(
      r.provider,
      r.model,
      money(r.usd),
      r.tokens ?? 'unknown',
      'tokens',
      ...(r.attempts ? [r.attempts, 'runs'] : []),
    )
  console.log(
    result.pending?.length ? 'Including reservations:' : 'Known API equivalent:',
    money(result.known_usd),
  )
  for (const r of [...result.models, ...result.plan.models]) if (r.basis) console.log(r.model, r.basis)
  for (const [key, l] of Object.entries(result.limits)) {
    const fmt = key === 'usd' ? money : percentage
    console.log(
      key,
      fmt(l.spent),
      'used',
      ...(l.cap == null ? [] : ['of', fmt(l.cap), 'remaining', fmt(l.remaining)]),
    )
    if (l.planned != null && result.plan.models.length && l.cap != null)
      console.log('  planned', fmt(l.planned), 'after plan', fmt(l.after))
  }
  if (Object.keys(result.priors ?? {}).length) {
    console.log(
      'Priors estimates, shared quota only:',
      [...new Set(Object.values(result.priors).map((s) => s.plan))].join(', '),
    )
    for (const [model, source] of Object.entries(result.priors))
      if (source.confidence === 'preliminary' || source.confidence === 'low')
        console.log(model, source.confidence, source.date)
  }
  for (const [p, choices] of Object.entries(result.alternatives)) {
    console.log(
      p,
      'shared remainder:',
      Object.entries(choices)
        .map(([m, n]) => m + ' ' + money(n))
        .join(' OR '),
    )
  }
  for (const a of result.pending ?? []) console.log('Reserved', a.id, a.model, money(a.usd))
  if (result.plan.models.length) console.log('Plan', money(result.plan.known_usd))
  if (result.full_repeats != null) console.log('Complete batches affordable:', result.full_repeats)
  if (result.fits != null) console.log(result.fits ? 'Within budget' : 'OVER BUDGET')
  for (const w of result.warnings) console.error('Warning:', w)
}

function limits(args) {
  const caps = {}
  if (args.usd != null) caps.usd = amount(args.usd)
  for (const p of ['claude', 'codex', 'gemini']) {
    if (args[p] == null) continue
    if (!args[p].endsWith('%')) throw Error('Expected ' + p + ' percentage, e.g. 1%')
    caps[p] = amount(args[p].slice(0, -1))
  }
  return caps
}

function calibration(args) {
  let weekly = {}
  try {
    weekly = JSON.parse(readFileSync(join(folder, 'weekly.json')))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  for (const p of ['claude', 'codex', 'gemini']) {
    if (args[p + '-weekly-usd'] != null) weekly[p] = args[p + '-weekly-usd']
  }
  for (const { model, usd } of estimates(args.weekly)) weekly[model] = usd
  for (const key of Object.keys(weekly)) {
    if (!['claude', 'codex'].includes(key)) providerOf(key)
    weekly[key] = amount(weekly[key])
  }
  return weekly
}

async function main() {
  const [command, ...rest] = process.argv.slice(2)
  if (!command || ['--help', 'help', '-h'].includes(command)) return console.log(help)
  if (
    !['status', 'report', 'budget', 'start', 'extend', 'stop', 'history', 'run', 'settle'].includes(command)
  )
    throw Error(help)
  const split = rest.indexOf('--')
  const cmd = split < 0 ? [] : rest.splice(split).slice(1)
  const string = { type: 'string' },
    flag = { type: 'boolean' },
    list = { ...string, multiple: true }
  const { values: a, positionals } = parseArgs({
    allowPositionals: true,
    args: rest,
    options: {
      session: string,
      runs: string,
      plan: string,
      estimate: list,
      weekly: list,
      usd: string,
      claude: string,
      codex: string,
      gemini: string,
      'gemini-plan': string,
      'gemini-weekly-usd': string,
      'claude-plan': string,
      'codex-plan': string,
      'claude-weekly-usd': string,
      'codex-weekly-usd': string,
      json: flag,
      offline: flag,
      attempt: string,
      actual: string,
    },
  })
  if (a.gemini != null || a['gemini-plan'] != null || a['gemini-weekly-usd'] != null) {
    if (command !== 'budget' || !a.gemini || positionals.length)
      throw Error('Use budget --gemini P% for standalone Antigravity estimates')
  }
  const shared = positionals[0]
  if (positionals.length) {
    if (
      positionals.length !== 1 ||
      !['start', 'budget'].includes(command) ||
      a.claude != null ||
      a.codex != null ||
      !shared.endsWith('%')
    )
      throw Error('Use one percentage with start or budget, or specify provider limits separately')
    a.claude = a.codex = shared
  }
  const selected = {}
  for (const provider of ['claude', 'codex', 'gemini'])
    if (a[provider + '-plan'] != null) selected[provider] = a[provider + '-plan']
  const usePlans = Object.keys(selected).length > 0
  const caps = limits(a)
  const hasCaps = Object.keys(caps).length > 0
  if (['start', 'extend'].includes(command) && !hasCaps) throw Error('Supply a budget')
  if (a.runs && (a.session || !['report', 'status'].includes(command)))
    throw Error('Use --runs alone with status or report')
  if (command !== 'run' && cmd.length) throw Error('Only run accepts a command')
  if (command === 'run') {
    if (!cmd.length || a.estimate?.length !== 1 || a.plan || hasCaps)
      throw Error('run requires one --estimate and a command')
    const cli = basename(cmd[0])
    const [estimate] = estimates(a.estimate)
    const index = cmd.findIndex((c) => c === '--model' || c === '-m')
    if (
      ['claude', 'codex'].includes(cli) &&
      (cli !== estimate.provider || index < 0 || cmd[index + 1] !== estimate.model)
    ) {
      throw Error('Specify --model matching the estimate')
    }
    if (
      (cli === 'codex' && (cmd[1] !== 'exec' || !cmd.includes('--json'))) ||
      (cli === 'claude' &&
        (!cmd.includes('-p') ||
          cmd.indexOf('--output-format') < 0 ||
          cmd[cmd.indexOf('--output-format') + 1] !== 'json')) ||
      (!['claude', 'codex'].includes(cli) && !cmd.some((c) => basename(c) === 'run_skill_case.py'))
    ) {
      throw Error('Use codex exec --json, claude -p --output-format json or run_skill_case.py')
    }
  }
  if (a.session && command === 'budget' && hasCaps)
    throw Error('Use an active session or standalone limits, not both')
  if ((a.plan || a.estimate) && !['budget', 'run'].includes(command)) throw Error('Use budget for estimates')
  const standalone = a.runs || (command === 'budget' && hasCaps)
  const scope = standalone ? null : (a.session ?? current())
  if (scope?.startsWith('task:') && !scope.slice(5)) throw Error('Name the task')
  const store = scope && ledger(folder, command === 'start')
  const active = store?.get(scope)
  if (command === 'history') {
    const history = store?.history(scope) ?? []
    if (a.json) console.log(JSON.stringify(history))
    else for (const result of history) display(result, false)
    return
  }
  if (!active && !standalone && !['start', 'status', 'report'].includes(command))
    throw Error('No active budget')
  if (command === 'start' && active) throw Error('Budget already active')
  if (
    active &&
    ((hasCaps && command !== 'extend') ||
      usePlans ||
      a.weekly ||
      a['claude-weekly-usd'] ||
      a['codex-weekly-usd'])
  ) {
    throw Error('Active budget uses pinned rates and caps. Use extend to increase limits.')
  }
  const warnings = new Set()
  const plans = new Map()
  const rows = a.runs
    ? runs(a.runs, warnings)
    : !scope || scope.startsWith('task:')
      ? []
      : transcripts(scope, warnings, plans)
  if (!rows.length && (a.runs || (!active && command !== 'start' && !standalone)))
    throw Error('No usage recorded')
  const plan = estimates(a.estimate)
  if (a.plan) {
    const past = runs(a.plan, warnings)
    if (!past.length) throw Error('No run metrics in ' + a.plan)
    plan.push(...past)
  }
  const manual = active ? {} : calibration(a)
  const detected = active?.detected ?? {}
  const skipped = active?.skipped ?? []
  if (!active) {
    for (const provider of ['claude', 'codex']) {
      if (!caps[provider] || selected[provider] != null || manual[provider]) continue
      const id = detectPlan(provider, scope, plans)
      if (id) detected[provider] = selected[provider] = id
      else if (shared && !Object.keys(manual).some((model) => providerOf(model) === provider)) {
        delete caps[provider]
        skipped.push(provider)
      }
    }
    if (skipped.length === 2)
      throw Error('No subscription detected. Supply --claude-plan, --codex-plan or a weekly USD calibration.')
  }
  const rates =
    active?.rates ??
    (rows.concat(plan).some((r) => r.parts) || command === 'start'
      ? await catalog(
          folder,
          a.offline || process.env.ALLOWANCE_OFFLINE === '1',
          rows.concat(plan).map((r) => r.model),
        )
      : {})
  const { weekly, sources } =
    active ??
    (Object.keys(selected).length
      ? await planRates(folder, a.offline || process.env.ALLOWANCE_OFFLINE === '1', selected, manual)
      : { weekly: manual, sources: {} })
  const pending = randomUUID()
  const processTask = (task) => {
    if (active?.id !== task?.id) throw Error('Budget changed. Retry.')
    if (command === 'start') {
      const baseline = summarize(rows, rates, warnings).models
      task = {
        caps,
        weekly,
        sources,
        detected,
        skipped,
        rates,
        baseline,
        receipts: [],
        pending: [],
        started: new Date().toISOString(),
      }
    }
    if (command === 'extend') {
      for (const [k, n] of Object.entries(caps)) task.caps[k] = (task.caps[k] ?? 0) + n
    }
    if (command === 'settle') {
      if (!task.pending.some((r) => r.id === a.attempt) || !a.actual)
        throw Error('Supply a pending ID and --actual MODEL=USD')
      const [model, value] = a.actual.split('=')
      if (a.actual.split('=').length !== 2) throw Error('Expected MODEL=USD')
      const usd = value === '0' ? 0 : amount(value)
      task.pending = task.pending.filter((r) => r.id !== a.attempt)
      task.receipts.push({ model, provider: providerOf(model), usd, tokens: null })
    }
    if (command === 'stop' && task.pending.length) throw Error('Settle pending runs before stopping')
    const reserved = task?.pending ?? []
    const spent = summarize(rows.concat(task?.receipts ?? [], reserved), rates, warnings, task?.baseline)
    const planned = summarize(plan, rates, warnings)
    const result = evaluate(spent, planned, task?.caps ?? caps, weekly, warnings, sources)
    result.detected_plans = detected
    result.skipped_providers = skipped
    result.priors = sources
    result.pending = [...reserved]
    if (task) result.started = task.started
    if (command === 'run' && result.fits) {
      task.pending.push({ ...plan[0], id: pending })
      return task
    }
    if (warnings.size && ['start', 'extend'].includes(command))
      console.error('Budget unchanged due to incomplete accounting')
    if (command === 'stop') task.report = { ...result, stopped: new Date().toISOString() }
    display(result, a.json)
    if (warnings.size) process.exitCode = 1
    else if (result.fits === false) process.exitCode = 3
    if (command === 'run' || (warnings.size && ['start', 'extend'].includes(command))) return
    return task
  }
  if (['start', 'extend', 'stop', 'run', 'settle'].includes(command)) store.edit(scope, processTask)
  else processTask(active)
  if (command === 'run' && !process.exitCode) {
    try {
      const receipts = execute(cmd, plan[0].model)
      const gaps = new Set()
      const actual = summarize(receipts, rates, gaps)
      if (gaps.size || receipts.some((r) => r.provider !== plan[0].provider || r.model !== plan[0].model)) {
        throw Error([...gaps].join(', ') || 'Receipt does not match reservation')
      }
      store.edit(scope, (task) => {
        if (!task?.pending.some((r) => r.id === pending)) throw Error('Reservation changed')
        task.pending = task.pending.filter((r) => r.id !== pending)
        task.receipts.push({ ...actual.models[0], attempts: 1 })
        return task
      })
    } catch (e) {
      throw Error('Check reservation ' + pending + ': ' + e.message)
    }
  }
}
main().catch((e) => {
  console.error('allowance:', e.message)
  process.exitCode = 2
})
