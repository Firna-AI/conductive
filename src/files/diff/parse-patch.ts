/** One row of a unified diff, with the old and the new line numbers. */
export type DiffRow =
  | { kind: 'hunk'; text: string }
  | {
      kind: 'context' | 'added' | 'removed'
      text: string
      oldLine: number | null
      newLine: number | null
    }
  /** A git note, such as "\ No newline at end of file". */
  | { kind: 'note'; text: string }

const hunkHeader = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/

/**
 * The lines of a hunk header: the first old and new line, and the count of
 * lines on each side. A count that the header leaves out is 1. A count of
 * 0 gives the line before the hunk as its start, as Git writes it.
 */
export interface HunkRange {
  oldStart: number
  oldLength: number
  newStart: number
  newLength: number
}

/** The lines of a `@@` header, or null when it is not one. */
export function hunkRange(header: string): HunkRange | null {
  const match = hunkHeader.exec(header)
  if (!match) return null
  return {
    oldStart: Number(match[1]),
    oldLength: match[2] === undefined ? 1 : Number(match[2]),
    newStart: Number(match[3]),
    newLength: match[4] === undefined ? 1 : Number(match[4]),
  }
}

/** The line that starts each section of a patch, one for each file. */
const fileHeader = 'diff --git '

/**
 * The lines of a patch. Git ends each line with LF, so only LF parts them:
 * a carriage return, a line or paragraph separator, or an invalid byte of
 * a file that the runner replaced stays inside its line.
 */
function patchLines(patch: string): string[] {
  const lines = patch.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

/**
 * The lines of a file text, as Git counts them: only LF parts them, a
 * final LF starts no other line, and a carriage return at the end of a
 * line does not show.
 */
export function textLines(text: string): string[] {
  return patchLines(text).map((line) =>
    line.endsWith('\r') ? line.slice(0, -1) : line,
  )
}

/**
 * Whether the header of a section of a patch adds or deletes its entry:
 * Git writes a `new file mode` or a `deleted file mode` line there. Only a
 * whole line of a section's header counts, before the first hunk of that
 * section. Each line of a hunk starts with its sign, so no text of a file
 * can read as such a line.
 */
function entryModes(patch: string): { created: boolean; deleted: boolean } {
  let deleted = false
  let created = false
  let inHunk = false
  for (const line of patchLines(patch)) {
    if (line.startsWith(fileHeader)) inHunk = false
    else if (line.startsWith('@@')) inHunk = true
    else if (inHunk) continue
    else if (line.startsWith('deleted file mode ')) deleted = true
    else if (line.startsWith('new file mode ')) created = true
  }
  return { created, deleted }
}

/**
 * Whether a patch deletes its file. A type change, such as a file that
 * becomes a link, deletes the old entry and adds a new one at the same
 * path, so its second section also holds a `new file mode` line, and the
 * path still holds a file.
 */
export function deletesFile(patch: string): boolean {
  const modes = entryModes(patch)
  return modes.deleted && !modes.created
}

/**
 * Whether a patch adds or deletes an entry: an added file, a deleted file,
 * or a change of type, which does both.
 */
export function changesEntry(patch: string): boolean {
  const modes = entryModes(patch)
  return modes.created || modes.deleted
}

/** The lines that the rows of a text diff add and remove. */
export function changedLines(rows: readonly DiffRow[]): {
  added: number
  removed: number
} {
  let added = 0
  let removed = 0
  for (const row of rows) {
    if (row.kind === 'added') added += 1
    else if (row.kind === 'removed') removed += 1
  }
  return { added, removed }
}

/**
 * Reads the hunks of a unified diff. The header of each file section, such
 * as `diff --git` and `+++`, does not show: a type change has two sections,
 * and the second header is no row of the first section.
 */
export function parsePatch(patch: string): DiffRow[] {
  const rows: DiffRow[] = []
  let oldLine: number | null = null
  let newLine: number | null = null
  let inHunk = false
  for (const ended of patchLines(patch)) {
    // A file with CRLF ends keeps its CR before each LF.
    const line = ended.endsWith('\r') ? ended.slice(0, -1) : ended
    if (line.startsWith(fileHeader)) {
      inHunk = false
      continue
    }
    if (line.startsWith('@@')) {
      const range = hunkRange(line)
      oldLine = range ? range.oldStart : null
      newLine = range ? range.newStart : null
      inHunk = true
      rows.push({ kind: 'hunk', text: line })
      continue
    }
    if (!inHunk) continue
    const sign = line[0] ?? ' '
    const text = line.slice(1)
    if (sign === '\\') {
      rows.push({ kind: 'note', text: line })
    } else if (sign === '+') {
      rows.push({ kind: 'added', text, oldLine: null, newLine })
      if (newLine !== null) newLine += 1
    } else if (sign === '-') {
      rows.push({ kind: 'removed', text, oldLine, newLine: null })
      if (oldLine !== null) oldLine += 1
    } else {
      rows.push({ kind: 'context', text, oldLine, newLine })
      if (oldLine !== null) oldLine += 1
      if (newLine !== null) newLine += 1
    }
  }
  return rows
}
