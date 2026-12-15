import { Buffer } from 'node:buffer'
import {
  codeBlock,
  decimal,
  inlineCode,
  joinMarkdown,
  link,
  markdownText,
  mdText,
  type Markdown,
} from './markdown.ts'
import {
  fillBudget,
  listBlocks,
  mutantList,
  type MutantList,
  type ReportPlace,
  type Shown,
} from './render-lists.ts'
import type {
  LanguageResult,
  MutationCounts,
  MutationLanguage,
  MutationRun,
} from './types.ts'

/** GitHub refuses a comment over 65,536 characters. */
export const COMMENT_PLACE: ReportPlace = {
  limit: 64_000,
  measure: (text) => text.length,
  elsewhere: mdText`in the job summary`,
}

/** GitHub drops the summary of a step over 1 MiB. */
export const SUMMARY_PLACE: ReportPlace = {
  limit: 1_000_000,
  measure: (text) => Buffer.byteLength(text, 'utf8'),
  elsewhere: mdText`in the file ${inlineCode('result.json')} of the run artifacts`,
}

function percent(numerator: number, denominator: number): Markdown {
  if (denominator === 0) return mdText`none`
  return mdText`${Math.round((numerator / denominator) * 100)}%`
}

function scoreLine(counts: MutationCounts, coveredOnly: boolean): Markdown {
  const numerator = counts.caught + counts.timedOut
  const denominator = coveredOnly
    ? numerator + counts.missed
    : numerator + counts.missed + counts.noCoverage
  return mdText`${percent(numerator, denominator)} (${numerator} caught or timed out / ${denominator} scored)`
}

function countsLine(result: LanguageResult): Markdown {
  const counts = result.counts
  return joinMarkdown(
    [
      mdText`Mutants: ${result.total}.`,
      mdText`Caught ${counts.caught}.`,
      mdText`Timed out ${counts.timedOut}.`,
      mdText`Missed ${counts.missed}.`,
      mdText`No coverage ${counts.noCoverage}.`,
      mdText`Not seen ${counts.notSeen}.`,
      mdText`Untested ${counts.untested}.`,
      mdText`Unviable ${counts.unviable}.`,
      mdText`Compile-error ${counts.compileError}.`,
      mdText`Runtime-error ${counts.runtimeError}.`,
      mdText`Ignored ${counts.ignored}.`,
      mdText`Ignored static ${result.ignoredStatic}.`,
    ],
    ' ',
  )
}

function statusBlocks(result: LanguageResult): Markdown[] {
  switch (result.status) {
    case 'complete':
      return [
        mdText`Status: complete in ${decimal(result.durationMs / 60_000, 1)} minutes.`,
      ]
    case 'stopped-early':
      return [
        mdText`Status: stopped early after testing ${result.tested} mutants. ${result.counts.untested} mutants remain untested.`,
      ]
    case 'no-changes':
      return [mdText`Status: no changed lines for this language.`]
    case 'failed':
      return result.message
        ? [mdText`Status: failed.`, codeBlock(result.message)]
        : [mdText`Status: failed. The mutation tool did not produce a result.`]
  }
}

interface ReportLists {
  lists: readonly MutantList[]
  shown: readonly Shown[]
  place: ReportPlace
}

function languageSection(
  title: Markdown,
  language: MutationLanguage,
  run: MutationRun,
  report: ReportLists,
): Markdown[] {
  const result = run[language]
  const heading = mdText`## ${title}`
  if (!result) {
    return [heading, mdText`Status: failed. No mutation result was produced.`]
  }
  const blocks = [heading, ...statusBlocks(result)]
  if (language === 'typescript' && result.relatedTestCount !== undefined) {
    blocks.push(
      mdText`Test choice: ${result.selectedTestCount ?? 0} nearest of ${result.relatedTestCount} related test files.`,
    )
  }
  if (result.status !== 'complete' && result.status !== 'stopped-early') {
    return blocks
  }
  blocks.push(
    countsLine(result),
    mdText`Score: ${scoreLine(result.counts, false)}.`,
    mdText`Covered-code score: ${scoreLine(result.counts, true)}.`,
  )
  report.lists.forEach((list, index) => {
    if (list.language !== language) return
    if (list.kind === 'notSeen') {
      blocks.push(
        mdText`#### Not seen: code in the Worker bundles that Miniflare tests run`,
        mdText`Some tests run this code inside Miniflare, where StrykerJS cannot switch mutants. Such a test can still catch these mutants.`,
      )
    }
    blocks.push(...listBlocks(list, report.shown[index], run, report.place))
  })
  return blocks
}

function howToRead(): Markdown[] {
  return [
    mdText`## How to read this`,
    mdText`A missed mutant survived the selected tests. It may show a behavior that the tests do not check.`,
    mdText`A no-coverage mutant is in code that no selected test ran.`,
    mdText`A missed or no-coverage mutant is not seen when its file is in the Worker bundles that Miniflare tests run, because StrykerJS cannot switch mutants there. The bundles hold the Worker runtime entries and every file that they import. This includes shared code, such as ${inlineCode('src/shared/')}. The scores leave not-seen mutants out.`,
    mdText`Rust mutation tests run only the crate that cargo-mutants selects for each mutant.`,
    mdText`Static TypeScript mutants are skipped because they run during module loading.`,
    mdText`The wrapper stops each mutation run at the configured time limit. The report never fails the pull request because of a score.`,
  ]
}

function headerBlocks(run: MutationRun): Markdown[] {
  const blocks = [
    mdText`<!-- mutation-report -->`,
    mdText`# Mutation report`,
    mdText`Report only. It never fails the pull request.`,
    mdText`Base commit: ${inlineCode(run.base)}. Head commit: ${inlineCode(run.head)}.`,
  ]
  if (run.repository) {
    const label = inlineCode(
      `${run.base.slice(0, 12)}...${run.head.slice(0, 12)}`,
    )
    const url = `https://github.com/${run.repository}/compare/${run.base}...${run.head}`
    blocks.push(mdText`Compare commits: ${link(label, url)}.`)
  }
  if (run.runUrl) {
    blocks.push(mdText`Run: ${link(mdText`GitHub Actions`, run.runUrl)}.`)
  }
  return blocks
}

function reportText(run: MutationRun, report: ReportLists): string {
  const blocks = [
    ...headerBlocks(run),
    ...languageSection(mdText`TypeScript`, 'typescript', run, report),
    ...languageSection(mdText`Rust`, 'rust', run, report),
    ...howToRead(),
  ]
  return `${markdownText(joinMarkdown(blocks, '\n\n'))}\n`
}

function mutantLists(run: MutationRun): MutantList[] {
  const lists: MutantList[] = []
  for (const language of ['typescript', 'rust'] as const) {
    const result = run[language]
    if (result?.status !== 'complete' && result?.status !== 'stopped-early') {
      continue
    }
    lists.push(mutantList(language, 'missed', result.missed))
    if (language === 'typescript') {
      lists.push(mutantList(language, 'noCoverage', result.noCoverage))
      lists.push(mutantList(language, 'notSeen', result.notSeen))
    }
  }
  return lists.filter((list) => list.count > 0)
}

/**
 * The report for one place. Each list gives one line for each file. Single
 * mutants then fill the budget of the place.
 */
export function renderMutationReport(
  run: MutationRun,
  place: ReportPlace,
): string {
  const lists = mutantLists(run)
  const render = (shown: readonly Shown[]): string =>
    reportText(run, { lists, shown, place })
  return render(fillBudget(run, lists, place, render))
}
