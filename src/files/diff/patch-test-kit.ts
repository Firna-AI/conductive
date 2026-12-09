import { diffGaps, type DiffGaps } from './diff-gaps'
import { parsePatch } from './parse-patch'

/**
 * Test kit that builds real diffs of one old text, so the gaps come from
 * `diffGaps` as they do in the app. Tests only.
 */

/** Line `n` of the old text, which has 60 lines. */
const oldLine = (n: number) => `const v${n} = ${n}`

const oldLines = Array.from({ length: 60 }, (_, index) => oldLine(index + 1))

const text = (lines: readonly string[]) => lines.map((l) => `${l}\n`).join('')

/** A change of the old text: `add` takes the place of `remove` lines from old line `at`. */
export interface Edit {
  at: number
  remove: number
  add: readonly string[]
}

/** The edits of each hunk. Git joins two changes with two or fewer lines between them. */
function hunksOf(edits: readonly Edit[]): Edit[][] {
  const hunks: Edit[][] = []
  for (const edit of edits) {
    const hunk = hunks[hunks.length - 1]
    const last = hunk?.[hunk.length - 1]
    if (hunk && last && edit.at - (last.at + last.remove) <= 2) hunk.push(edit)
    else hunks.push([edit])
  }
  return hunks
}

/** The rows of a hunk with one line of context, from `from` to `to`. */
function hunkBody(hunk: readonly Edit[], from: number, to: number): string[] {
  const body: string[] = []
  let at = from
  for (const edit of hunk) {
    for (; at < edit.at; at += 1) body.push(` ${oldLine(at)}`)
    for (; at < edit.at + edit.remove; at += 1) body.push(`-${oldLine(at)}`)
    body.push(...edit.add.map((added) => `+${added}`))
  }
  for (; at <= to; at += 1) body.push(` ${oldLine(at)}`)
  return body
}

/**
 * The gaps of the diff of the old text after `edits`, in order and apart,
 * with one line of context, as Git writes it.
 */
export function editedGaps(edits: readonly Edit[]): DiffGaps {
  const patch = ['diff --git a/x.ts b/x.ts', '--- a/x.ts', '+++ b/x.ts']
  let moved = 0
  for (const hunk of hunksOf(edits)) {
    const first = hunk[0]
    const last = hunk[hunk.length - 1]
    if (!first || !last) continue
    const from = Math.max(1, first.at - 1)
    const to = Math.min(oldLines.length, last.at + last.remove)
    const grows = hunk.reduce((sum, e) => sum + e.add.length - e.remove, 0)
    const length = to - from + 1
    patch.push(
      `@@ -${from},${length} +${from + moved},${length + grows} @@`,
      ...hunkBody(hunk, from, to),
    )
    moved += grows
  }
  const next: string[] = []
  let at = 1
  for (const edit of edits) {
    next.push(...oldLines.slice(at - 1, edit.at - 1), ...edit.add)
    at = edit.at + edit.remove
  }
  next.push(...oldLines.slice(at - 1))
  const whole = `${patch.join('\n')}\n`
  const diff = {
    patch: whole,
    binary: false,
    oldContent: text(oldLines),
    newContent: text(next),
  }
  const gaps = diffGaps(diff, parsePatch(whole))
  if (!gaps) throw new Error('The edits give no gaps.')
  return gaps
}
