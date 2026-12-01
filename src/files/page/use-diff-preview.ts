import { useState } from 'react'
import type { BranchChangedFile } from '../../shared/generated/BranchChangedFile'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { deletesFile } from '../diff/parse-patch'
import type { Loaded } from '../model/resource-loader'

/**
 * What a diff tab offers of the Preview of its file. This one state decides
 * the switch between Preview and Diff, the file read of Markdown Preview,
 * and the page of an HTML file:
 *
 * - `waiting`: the tab waits for the diff reply, which alone tells whether
 *   the file of a path that Changes leaves out is deleted.
 * - `switch`: the tab has the switch, as its file tab has the switch between
 *   Preview and Source.
 * - `diff-only`: the tab shows Diff with no switch, also when its address
 *   names Preview, because its file tab has no Preview or its file is
 *   deleted.
 */
export type DiffPreview = 'waiting' | 'switch' | 'diff-only'

/**
 * What a diff read that answered tells of the deletion of its file, or null
 * while the read runs. A text diff with no new text deletes its file. For a
 * path that Changes leaves out, a binary patch whose section headers delete
 * the file does too, because Changes tells it only for the paths that it
 * lists. A size error that says whether the current file exists tells it.
 * Each other failed read tells nothing, so the file counts as not deleted.
 */
function toldDeletion(
  read: Loaded<DiffResponse> | null,
  listed: boolean,
): boolean | null {
  if (read === null || read.status === 'loading') return null
  if (read.status === 'failed') {
    const { error } = read
    return error.kind === 'too-large' && error.currentExists === false
  }
  const reply = read.value
  if (!reply.binary && reply.newContent === null) return true
  return !listed && reply.binary && deletesFile(reply.patch)
}

/**
 * The Preview of a diff tab, and whether its file is deleted. `previews`
 * says that the file tab of the path has Preview: a Markdown file, or an
 * HTML file that shows its page. `read` is the last read of the diff, also
 * while a placeholder takes its place, so a placeholder keeps what the
 * last reply told. A binary diff keeps the switch, because no Preview uses
 * the text of the diff.
 *
 * While Changes lists the path, its row tells a deletion at once, and a
 * reply can tell one too. For a path that Changes leaves out, only a reply
 * tells it, so the tab waits for the first one. A later read keeps what the
 * last reply told while it runs, so the switch does not come and go.
 */
export function useDiffPreview(
  path: string,
  previews: boolean,
  changed: BranchChangedFile | undefined,
  read: Loaded<DiffResponse> | null,
): { preview: DiffPreview; deleted: boolean } {
  const told = toldDeletion(read, changed !== undefined)
  /** What the last read of the path that answered told. */
  const [last, setLast] = useState<{ path: string; deleted: boolean } | null>(
    null,
  )
  if (told !== null && (last?.path !== path || last.deleted !== told)) {
    setLast({ path, deleted: told })
  }
  const fromRead = told ?? (last?.path === path ? last.deleted : null)
  const deleted = changed
    ? changed.change === 'deleted' || fromRead === true
    : fromRead
  let preview: DiffPreview = 'switch'
  if (!previews || deleted === true) preview = 'diff-only'
  else if (deleted === null) preview = 'waiting'
  return { preview, deleted: deleted === true }
}
