import { splitPath } from '../navigation'
import type { FilesSnapshot } from './files-store'
import type { Loaded } from './resource-loader'

/**
 * The text that a screen shows for a file of a report or a reply: its
 * display path, which hides each secret value. The Worker leaves the
 * display path out when it equals the real path, so a record without one
 * shows its real path. A label is text only: it never becomes a path, a
 * key, an address, or a request.
 */
export function pathLabel(record: {
  path: string
  displayPath?: string
}): string {
  return record.displayPath ?? record.path
}

/**
 * Whether the label of a record hides a secret value: its label is not its
 * real path. The real path of such a record then leaves no screen: no copy,
 * no mention, and no item of a menu takes it. This is the one check of the
 * list of `@`, the row menu, and the tab menu. An entry of a moved folder
 * keeps its old label until its update, so it hides one until then too.
 */
export function hidesSecret(record: {
  path: string
  displayPath?: string
}): boolean {
  return pathLabel(record) !== record.path
}

/** The name that a tab or a header shows when no record names its file. */
export const unknownFileName = 'File'

/**
 * The label of a real path from the lists of the workspace, or null when
 * neither list names it. A diff looks in Changes first, and a file looks in
 * All files first.
 */
function listLabel(
  snapshot: FilesSnapshot,
  path: string,
  kind: 'file' | 'diff',
): string | null {
  const entry = snapshot.tree?.entries.get(path)
  const changed = snapshot.changes?.files.find((file) => file.path === path)
  const [first, second] = kind === 'diff' ? [changed, entry] : [entry, changed]
  const record = first ?? second
  return record ? pathLabel(record) : null
}

/** The read of a file or a diff, as a page names it. */
type LabelledRead = Loaded<{ path: string; displayPath?: string }>

/**
 * The label that the last size error of a path gave: from the read of the
 * page, or else from the last read of the path that gave a label. Null when
 * no size error gave that label.
 */
function sizeErrorLabel(
  snapshot: FilesSnapshot,
  path: string,
  read: LabelledRead | null,
): string | null {
  if (read?.status === 'failed' && read.error.kind === 'too-large') {
    const { displayPath } = read.error
    if (displayPath !== undefined) return displayPath
  }
  const last = snapshot.readLabels.get(path)
  return last?.sizeError === true ? last.label : null
}

/**
 * The label of an open page: from the reply of its read for its path, or
 * else the label of its tab, as `tabLabel` gives it, or null when no record
 * names the file. So a page whose read fails, and a page that shows again
 * before its read answers, keep the label of the last read of a path that
 * no list names.
 *
 * A size error can give a label that hides a secret value while a list
 * still gives the old plain label, as after a new start of the cloud
 * computer that hides a new value. That size error label then replaces the
 * list label, so the page shows no value and offers no page whose address
 * holds it. In each other case the list label comes first, so a plain size
 * error label never replaces a list label that hides a value.
 */
export function pageLabel(
  snapshot: FilesSnapshot,
  path: string,
  kind: 'file' | 'diff',
  read: LabelledRead | null,
): string | null {
  if (read?.status === 'ready' && read.value.path === path) {
    return pathLabel(read.value)
  }
  const sized = sizeErrorLabel(snapshot, path, read)
  if (sized !== null && hidesSecret({ path, displayPath: sized })) {
    const list = listLabel(snapshot, path, kind)
    if (list !== null && !hidesSecret({ path, displayPath: list })) return sized
  }
  return tabLabel(snapshot, path, kind)
}

/**
 * The label of the path of a tab: from the lists, or else from the last
 * read of the path, or null when neither names the file. A path that no
 * list names, such as an ignored file, so shows its name after its page
 * read it once.
 */
export function tabLabel(
  snapshot: FilesSnapshot,
  path: string,
  kind: 'file' | 'diff',
): string | null {
  return (
    listLabel(snapshot, path, kind) ??
    snapshot.readLabels.get(path)?.label ??
    null
  )
}

/**
 * Whether the label of a tab, from `tabLabel`, hides a secret value, as
 * `hidesSecret` says. A tab whose label is not known yet, which shows
 * "File", counts as hiding one, so a missing label lets no value through.
 */
export function tabHidesSecret(path: string, label: string | null): boolean {
  return label === null || hidesSecret({ path, displayPath: label })
}

/** The file name of a label, or the word for a file that no record names. */
export function labelName(label: string | null): string {
  return label === null ? unknownFileName : splitPath(label).name
}
