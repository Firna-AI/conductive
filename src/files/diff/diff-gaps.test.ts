import { describe, expect, it } from 'vitest'
import { diffGaps, type DiffTexts } from './diff-gaps'
import { viewRows, type ViewRow } from './diff-rows'
import { parsePatch } from './parse-patch'

/** Lines `l1` to `l<count>`, each ended with LF. */
function numbered(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `l${index + 1}`)
}

const text = (lines: readonly string[]) => lines.map((l) => `${l}\n`).join('')

// Line 25 changes and a line follows line 50. The patch has one line of
// context, so the gaps come from the headers, not from three lines.
const oldLines = numbered(60)
const newLines = [
  ...numbered(24),
  'x25',
  ...numbered(50).slice(25),
  'new',
  ...numbered(60).slice(50),
]
const patch = [
  'diff --git a/a.ts b/a.ts',
  '--- a/a.ts',
  '+++ b/a.ts',
  '@@ -24,3 +24,3 @@ top',
  ' l24',
  '-l25',
  '+x25',
  ' l26',
  '@@ -50,2 +50,3 @@ middle',
  ' l50',
  '+new',
  ' l51',
].join('\n')

const changed: DiffTexts = {
  patch,
  binary: false,
  oldContent: text(oldLines),
  newContent: text(newLines),
}

/** A short form of a row: `r<index>`, `old/new:text`, or `gap<n>:buttons:hidden`. */
function short(row: ViewRow): string {
  if (row.kind === 'patch') return `r${row.index}`
  if (row.kind === 'shown') return `${row.oldLine}/${row.newLine}:${row.text}`
  return `gap${row.gap}:${row.buttons.join(',')}:${row.hidden}`
}

describe('diffGaps', () => {
  it('reads the gaps from the hunk headers and the line count of the new text', () => {
    const gaps = diffGaps(changed, parsePatch(patch))
    expect(gaps?.gaps).toEqual([
      { old: 1, new: 1, size: 23, edge: 'top' },
      { old: 27, new: 27, size: 23, edge: null },
      { old: 52, new: 53, size: 9, edge: 'bottom' },
    ])
  })

  it('counts a last line without a line feed, after the note of Git', () => {
    const noEnd: DiffTexts = {
      patch: '@@ -2 +2 @@\n-b\n+B\n\\ No newline at end of file\n',
      binary: false,
      oldContent: 'a\r\nb',
      newContent: 'a\r\nB',
    }
    // A header without a count has one line, and the CR does not count.
    expect(diffGaps(noEnd, parsePatch(noEnd.patch))?.gaps).toEqual([
      { old: 1, new: 1, size: 1, edge: 'top' },
      { old: 3, new: 3, size: 0, edge: 'bottom' },
    ])
  })

  it('reads a hunk with no new lines as starting after its start line', () => {
    const removal: DiffTexts = {
      patch: '@@ -3,1 +2,0 @@\n-c\n',
      binary: false,
      oldContent: 'a\nb\nc\nd\n',
      newContent: 'a\nb\nd\n',
    }
    expect(diffGaps(removal, parsePatch(removal.patch))?.gaps).toEqual([
      { old: 1, new: 1, size: 2, edge: 'top' },
      { old: 4, new: 3, size: 1, edge: 'bottom' },
    ])
  })

  it('gives no gaps to an added, deleted, binary, or type-changed file, a diff without hunks, or texts that the rows do not match', () => {
    const added = `diff --git a/a b/a\nnew file mode 100644\n--- /dev/null\n+++ b/a\n@@ -0,0 +1 @@\n+a\n`
    const link = `diff --git a/a b/a\ndeleted file mode 100644\n--- a/a\n+++ /dev/null\n@@ -1 +0,0 @@\n-a\ndiff --git a/a b/a\nnew file mode 120000\n--- /dev/null\n+++ b/a\n@@ -0,0 +1 @@\n+b\n`
    const cases: Record<string, DiffTexts> = {
      added: { patch: added, binary: false, oldContent: '', newContent: 'a\n' },
      deleted: { ...changed, newContent: null },
      binary: { ...changed, binary: true },
      'type change': {
        patch: link,
        binary: false,
        oldContent: 'a\n',
        newContent: 'b',
      },
      'no hunks': {
        ...changed,
        patch: 'diff --git a/a b/a\nold mode 100644\nnew mode 100755\n',
      },
    }
    const found = Object.fromEntries(
      Object.entries(cases).map(([name, diff]) => [
        name,
        diffGaps(diff, parsePatch(diff.patch)),
      ]),
    )
    expect(found).toEqual({
      added: null,
      deleted: null,
      binary: null,
      'type change': null,
      'no hunks': null,
    })
  })

  it('gives no gaps when the gaps and the rows of the hunks do not rebuild both texts in order', () => {
    const withLine = (lines: readonly string[], at: number, line: string) =>
      text(lines.map((each, index) => (index === at - 1 ? line : each)))
    const cases: Record<string, DiffTexts> = {
      'other text': { ...changed, newContent: text(numbered(61)) },
      'other length': { ...changed, newContent: text(newLines.slice(0, 40)) },
      // The first header counts one more line than its hunk holds, and the
      // second one less. The blank lines between them read the same one
      // line later, but each line after the first hunk has a wrong number.
      'header count': {
        patch: '@@ -1,2 +1,2 @@\n-x\n+X\n@@ -5 +5 @@\n \n-y\n+Y\n',
        binary: false,
        oldContent: 'x\n\n\n\ny\n',
        newContent: 'X\n\n\n\nY\n',
      },
      'two more old lines': { ...changed, oldContent: text(numbered(62)) },
      // Line 10 hides in the top gap, and only the new text changes it.
      'change in a gap': {
        ...changed,
        newContent: withLine(newLines, 10, 'y10'),
      },
      'hunks in reverse order': {
        ...changed,
        patch: [
          '@@ -50,2 +50,3 @@ middle',
          ' l50',
          '+new',
          ' l51',
          '@@ -24,3 +24,3 @@ top',
          ' l24',
          '-l25',
          '+x25',
          ' l26',
        ].join('\n'),
      },
    }
    const found = Object.fromEntries(
      Object.entries(cases).map(([name, diff]) => [
        name,
        diffGaps(diff, parsePatch(diff.patch)),
      ]),
    )
    expect(found).toEqual({
      'other text': null,
      'other length': null,
      'header count': null,
      'two more old lines': null,
      'change in a gap': null,
      'hunks in reverse order': null,
    })
  })
})

describe('viewRows', () => {
  const rows = parsePatch(patch)
  const gaps = diffGaps(changed, rows)
  const none = { down: 0, up: 0 }

  it('gives the top gap only up, a middle gap down then up, and a short gap Show all', () => {
    expect(viewRows(rows, gaps, [none, none, none]).map(short)).toEqual([
      'gap0:up:23',
      'r1',
      'r2',
      'r3',
      'r4',
      'gap1:down,up:23',
      'r6',
      'r7',
      'r8',
      'gap2:all:9',
    ])
  })

  it('shows down lines over the row and up lines under it, with both line numbers', () => {
    const shown = viewRows(rows, gaps, [
      { down: 0, up: 21 },
      { down: 2, up: 1 },
      none,
    ])
    expect(shown.map(short)).toEqual([
      'gap0:all:2',
      ...numbered(23)
        .slice(2)
        .map((line, at) => `${at + 3}/${at + 3}:${line}`),
      'r1',
      'r2',
      'r3',
      'r4',
      '27/27:l27',
      '28/28:l28',
      'gap1:all:20',
      '49/49:l49',
      'r6',
      'r7',
      'r8',
      'gap2:all:9',
    ])
  })

  it('drops the row of a gap that shows whole, and keeps the row of a hunk at line 1', () => {
    const top: DiffTexts = {
      patch: '@@ -1,2 +1,2 @@\n-a\n+A\n b\n',
      binary: false,
      oldContent: 'a\nb\nc\nd\n',
      newContent: 'A\nb\nc\nd\n',
    }
    const topRows = parsePatch(top.patch)
    const topGaps = diffGaps(top, topRows)
    expect(
      viewRows(topRows, topGaps, [none, { down: 2, up: 0 }]).map(short),
    ).toEqual(['r0', 'r1', 'r2', 'r3', '3/3:c', '4/4:d'])
  })

  it('gives the rows of the patch without gaps', () => {
    expect(viewRows(rows, null, []).map(short)).toEqual(
      rows.map((_, index) => `r${index}`),
    )
  })
})
