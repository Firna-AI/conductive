import {
  inlineCode,
  joinMarkdown,
  link,
  markdownText,
  mdText,
  type Markdown,
} from './markdown.ts'
import type { MutationEntry, MutationLanguage, MutationRun } from './types.ts'

/** A place that shows the report, with its size limit. */
export interface ReportPlace {
  /** The most units of `measure` that the report may take. */
  limit: number
  measure: (text: string) => number
  /** Where a reader finds the mutants that this place leaves out. */
  elsewhere: Markdown
}

type ListKind = 'missed' | 'noCoverage' | 'notSeen'

interface FileGroup {
  file: string
  /** The mutants of the file, in line order. */
  entries: MutationEntry[]
}

/** The mutants of one kind of one language, by file in path order. */
export interface MutantList {
  language: MutationLanguage
  kind: ListKind
  files: FileGroup[]
  count: number
}

/** How many file lines and single mutants of a list the report shows. */
export interface Shown {
  files: number
  entries: number
}

const TITLES: Record<ListKind, Markdown> = {
  missed: mdText`Missed mutants`,
  noCoverage: mdText`No-coverage mutants`,
  notSeen: mdText`Not-seen mutants`,
}

// The single mutants fill the budget in this order of kinds: the missed
// mutants of both languages first.
const FILL_ORDER: Record<ListKind, number> = {
  missed: 0,
  noCoverage: 1,
  notSeen: 2,
}

function byText(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0
}

export function mutantList(
  language: MutationLanguage,
  kind: ListKind,
  entries: readonly MutationEntry[],
): MutantList {
  const groups = new Map<string, MutationEntry[]>()
  for (const entry of entries) {
    groups.set(entry.file, [...(groups.get(entry.file) ?? []), entry])
  }
  const files = [...groups.entries()]
    .sort(([first], [second]) => byText(first, second))
    .map(([file, group]) => ({
      file,
      entries: [...group].sort((first, second) => first.line - second.line),
    }))
  return { language, kind, files, count: entries.length }
}

function count(value: number, one: Markdown, many: Markdown): Markdown {
  return mdText`${value} ${value === 1 ? one : many}`
}

function lineRanges(lines: readonly number[]): Markdown {
  const ranges: Markdown[] = []
  let start = lines[0] ?? 0
  lines.forEach((line, index) => {
    const next = lines[index + 1]
    if (next === line + 1) return
    ranges.push(start === line ? mdText`${line}` : mdText`${start}-${line}`)
    start = next ?? 0
  })
  return joinMarkdown(ranges, ', ')
}

function fileUrl(run: MutationRun, file: string): string {
  const path = file.split('/').map(encodeURIComponent).join('/')
  return `https://github.com/${run.repository}/blob/${run.head}/${path}`
}

function fileLine(group: FileGroup, run: MutationRun): Markdown {
  const name = inlineCode(group.file)
  const label = run.repository ? link(name, fileUrl(run, group.file)) : name
  const lines = [...new Set(group.entries.map((entry) => entry.line))]
  const word = lines.length === 1 ? mdText`line` : mdText`lines`
  const mutants = count(group.entries.length, mdText`mutant`, mdText`mutants`)
  return mdText`- ${label}: ${mutants} on ${word} ${lineRanges(lines)}.`
}

function entryText(entry: MutationEntry): Markdown {
  if (entry.description) return inlineCode(entry.description)
  const mutator = inlineCode(entry.mutator)
  return entry.replacement
    ? mdText`${mutator}. Replacement ${inlineCode(entry.replacement)}`
    : mdText`${mutator}. No replacement text`
}

function entryLine(entry: MutationEntry, run: MutationRun): Markdown {
  const name = mdText`Line ${entry.line}`
  const url = `${fileUrl(run, entry.file)}#L${entry.line}`
  const label = run.repository ? link(name, url) : name
  return mdText`  - ${label}: ${entryText(entry)}.`
}

/** The heading, the file lines with their single mutants, and the rest. */
export function listBlocks(
  list: MutantList,
  shown: Shown,
  run: MutationRun,
  place: ReportPlace,
): Markdown[] {
  const files = count(list.files.length, mdText`file`, mdText`files`)
  const blocks = [mdText`#### ${TITLES[list.kind]}: ${list.count} in ${files}`]
  const lines: Markdown[] = []
  let index = 0
  for (const group of list.files.slice(0, shown.files)) {
    lines.push(fileLine(group, run))
    for (const entry of group.entries) {
      if (index < shown.entries) lines.push(entryLine(entry, run))
      index += 1
    }
  }
  if (lines.length > 0) blocks.push(joinMarkdown(lines, '\n'))
  const moreFiles = list.files.length - shown.files
  const more = list.count - shown.entries
  const mutants = count(more, mdText`more mutant`, mdText`more mutants`)
  if (moreFiles > 0) {
    const fileCount = count(moreFiles, mdText`more file`, mdText`more files`)
    blocks.push(mdText`${fileCount} and ${mutants} are ${place.elsewhere}.`)
  } else if (more > 0) {
    const verb = more === 1 ? mdText`is` : mdText`are`
    blocks.push(mdText`${mutants} ${verb} ${place.elsewhere}.`)
  }
  return blocks
}

interface Item {
  list: number
  kind: keyof Shown
  cost: number
}

/**
 * Chooses what the lists show within the budget of the place: first the
 * line of each file, then single mutants, in the fill order of their kind.
 * It stops at the first line that does not fit. `render` gives the report
 * text for a choice.
 */
export function fillBudget(
  run: MutationRun,
  lists: readonly MutantList[],
  place: ReportPlace,
  render: (shown: readonly Shown[]) => string,
): Shown[] {
  const shown = lists.map(() => ({ files: 0, entries: 0 }))
  // With nothing shown, each list says how many files and mutants it
  // leaves out. That is the longest form of its last line, so the sum
  // below never gives less than the real size.
  let used = place.measure(render(shown))
  const order = lists
    .map((list, index) => ({ list, index }))
    .sort((a, b) => FILL_ORDER[a.list.kind] - FILL_ORDER[b.list.kind])
  const items: Item[] = []
  for (const { list, index } of order) {
    for (const group of list.files) {
      const text = markdownText(fileLine(group, run))
      items.push({ list: index, kind: 'files', cost: place.measure(text) + 2 })
    }
  }
  for (const { list, index } of order) {
    for (const entry of list.files.flatMap((group) => group.entries)) {
      const text = markdownText(entryLine(entry, run))
      items.push({
        list: index,
        kind: 'entries',
        cost: place.measure(text) + 1,
      })
    }
  }
  const taken: Item[] = []
  for (const item of items) {
    if (used + item.cost > place.limit) break
    used += item.cost
    shown[item.list][item.kind] += 1
    taken.push(item)
  }
  // The sum is an upper bound, so this check only guards the limit.
  for (let item = taken.pop(); item; item = taken.pop()) {
    if (place.measure(render(shown)) <= place.limit) break
    shown[item.list][item.kind] -= 1
  }
  return shown
}
