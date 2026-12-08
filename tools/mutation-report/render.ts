import type {
  LanguageResult,
  MutationCounts,
  MutationEntry,
  MutationRun,
} from './types.ts'

export interface RenderOptions {
  listLimit?: number
  maxCharacters?: number
  comment?: boolean
}

function percent(numerator: number, denominator: number): string {
  if (denominator === 0) return 'none'
  return `${Math.round((numerator / denominator) * 100)}%`
}

function duration(minutes: number): string {
  return `${minutes.toFixed(1)} minutes`
}

function scoreLine(counts: MutationCounts, coveredOnly: boolean): string {
  const numerator = counts.caught + counts.timedOut
  const denominator = coveredOnly
    ? numerator + counts.missed
    : numerator + counts.missed + counts.noCoverage
  return `${percent(numerator, denominator)} (${numerator} caught or timed out / ${denominator} scored)`
}

function fileLink(entry: MutationEntry, run: MutationRun): string {
  const label = `${entry.file}:${entry.line}`
  if (!run.repository) return label
  const path = entry.file.split('/').map(encodeURIComponent).join('/')
  return `[${label}](${`https://github.com/${run.repository}/blob/${run.head}/${path}#L${entry.line}`})`
}

function mutantList(
  title: string,
  entries: readonly MutationEntry[],
  run: MutationRun,
  limit: number | undefined,
): string[] {
  if (entries.length === 0) return []
  const shown = limit === undefined ? entries : entries.slice(0, limit)
  const lines = [`#### ${title}`]
  for (const entry of shown) {
    const description = entry.description ?? entry.mutator
    lines.push(
      `- ${fileLink(entry, run)} — ${description}. Replacement \`${entry.replacement}\`.`,
    )
  }
  if (shown.length < entries.length) {
    lines.push(`- ${entries.length - shown.length} more in the job summary.`)
  }
  return lines
}

function countsLine(result: LanguageResult): string {
  const counts = result.counts
  return [
    `Mutants: ${result.total}.`,
    `Caught ${counts.caught}.`,
    `Timed out ${counts.timedOut}.`,
    `Missed ${counts.missed}.`,
    `No coverage ${counts.noCoverage}.`,
    `Not seen ${counts.notSeen}.`,
    `Untested ${counts.untested}.`,
    `Unviable ${counts.unviable}.`,
    `Compile-error ${counts.compileError}.`,
    `Runtime-error ${counts.runtimeError}.`,
    `Ignored ${counts.ignored}.`,
    `Ignored static ${result.ignoredStatic}.`,
  ].join(' ')
}

function statusLine(result: LanguageResult): string {
  switch (result.status) {
    case 'complete':
      return `Status: complete in ${duration(result.durationMs / 60_000)}.`
    case 'stopped-early':
      return `Status: stopped early after testing ${result.tested} mutants. ${result.counts.untested} mutants remain untested.`
    case 'no-changes':
      return 'Status: no changed lines for this language.'
    case 'failed':
      return `Status: failed. ${result.message ?? 'The mutation tool did not produce a result.'}`
  }
}

function languageSection(
  title: string,
  result: LanguageResult | undefined,
  run: MutationRun,
  options: RenderOptions,
): string[] {
  const missing: LanguageResult = result ?? {
    language: title === 'TypeScript' ? 'typescript' : 'rust',
    status: 'failed',
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: {
      caught: 0,
      timedOut: 0,
      missed: 0,
      noCoverage: 0,
      notSeen: 0,
      unviable: 0,
      compileError: 0,
      runtimeError: 0,
      ignored: 0,
      untested: 0,
    },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
    message: 'No mutation result was produced.',
  }
  const lines = [`## ${title}`, statusLine(missing)]
  if (
    missing.language === 'typescript' &&
    missing.relatedTestCount !== undefined
  ) {
    lines.push(
      `Test choice: ${missing.selectedTestCount ?? 0} nearest of ${missing.relatedTestCount} related test files.`,
    )
  }
  if (missing.status === 'complete' || missing.status === 'stopped-early') {
    lines.push(countsLine(missing))
    lines.push(`Score: ${scoreLine(missing.counts, false)}.`)
    lines.push(`Covered-code score: ${scoreLine(missing.counts, true)}.`)
    lines.push(
      ...mutantList('Missed mutants', missing.missed, run, options.listLimit),
    )
    if (missing.language === 'typescript') {
      lines.push(
        ...mutantList(
          'No-coverage mutants',
          missing.noCoverage,
          run,
          options.listLimit,
        ),
      )
      if (missing.notSeen.length > 0) {
        lines.push(
          '#### Not seen: code in the Worker bundles that Miniflare tests run',
        )
        lines.push(
          'Some tests run this code inside Miniflare, where StrykerJS cannot switch mutants. Such a test can still catch these mutants.',
        )
        lines.push(
          ...mutantList(
            'Not-seen mutants',
            missing.notSeen,
            run,
            options.listLimit,
          ),
        )
      }
    }
  }
  return lines
}

function howToRead(): string[] {
  return [
    '## How to read this',
    'A missed mutant survived the selected tests. It may show a behavior that the tests do not check.',
    'A no-coverage mutant was not covered by Vitest.',
    'A missed or no-coverage mutant is not seen when its file is in the Worker bundles that Miniflare tests run, because StrykerJS cannot switch mutants there. The bundles hold the Worker runtime entries and every file that they import. This includes shared code, such as `src/shared/`. The scores leave not-seen mutants out.',
    'Rust mutation tests run only the crate that cargo-mutants selects for each mutant.',
    'Static TypeScript mutants are skipped because they run during module loading.',
    'The wrapper stops each mutation run at the configured time limit. The report never fails the pull request because of a score.',
  ]
}

export function renderMutationReport(
  run: MutationRun,
  options: RenderOptions = {},
): string {
  const lines = [
    '<!-- mutation-report -->',
    '# Mutation report',
    'Report only. It never fails the pull request.',
  ]
  lines.push(`Base commit: ${run.base}. Head commit: ${run.head}.`)
  if (run.repository) {
    lines.push(
      `Compare commits: [${run.base.slice(0, 12)}...${run.head.slice(0, 12)}](https://github.com/${run.repository}/compare/${run.base}...${run.head}).`,
    )
  }
  if (run.runUrl) lines.push(`Run: [GitHub Actions](${run.runUrl}).`)
  lines.push(...languageSection('TypeScript', run.typescript, run, options))
  lines.push(...languageSection('Rust', run.rust, run, options))
  lines.push(...howToRead())
  let report = `${lines.join('\n\n')}\n`
  const maxCharacters = options.maxCharacters
  if (maxCharacters !== undefined && report.length > maxCharacters) {
    report = `${report.slice(0, Math.max(0, maxCharacters - 43))}\n\n_Report shortened to fit the comment limit._\n`
  }
  return report
}

export function renderComment(run: MutationRun): string {
  const capped = renderMutationReport(run, { comment: true, listLimit: 100 })
  if (capped.length <= 64_000) return capped
  return renderMutationReport(run, {
    comment: true,
    listLimit: 0,
    maxCharacters: 64_000,
  })
}

export function typescriptWarnings(run: MutationRun): string[] {
  return (run.typescript?.missed ?? []).map(
    (entry) =>
      `::warning file=${entry.file},line=${entry.line}::Missed mutation ${entry.mutator}`,
  )
}
