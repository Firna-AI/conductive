import type { BrowserChangesResponse } from '../../shared/generated/BrowserChangesResponse'
import type { FilesError } from '../api/files-errors'
import type { FailedRepairs } from './failed-repairs'
import type { FileTree } from './tree-model'

/** The label that the last file or diff read of a path gave. */
export interface ReadLabel {
  label: string
  /** A size error of the read gave the label, in place of a reply. */
  sizeError: boolean
}

/** What the screens read from the files store of one workspace. */
export interface FilesSnapshot {
  tree: FileTree | null
  /** Why the tree did not load, while no tree shows. */
  treeError: FilesError | null
  /**
   * The cloud computer could not read the files. `tree` is the saved tree,
   * or empty when none was saved. A newer full report or cutoff can clear it.
   */
  treeUnavailable: boolean
  changes: BrowserChangesResponse | null
  changesError: FilesError | null
  /** The folders that the user opened or closed in this page session. */
  folders: ReadonlyMap<string, boolean>
  /** Grows when affected paths cannot be named, including tree replacement. */
  epoch: number
  /** Grows for each path whose content an event may have changed. */
  versions: ReadonlyMap<string, number>
  /**
   * The file lists whose fresh full report was lost too. Each repair stays
   * until a full report or a read with a newer cutoff ends it.
   */
  failedRepairs: FailedRepairs
  /**
   * The folder that a press on its chip showed last, so All files scrolls
   * to it. `count` grows with each press, also on the same folder.
   */
  revealed: { path: string; count: number } | null
  /**
   * The label of each real path from the last file or diff read of it in
   * this page session that gave one, so a tab can name a file that no list
   * names.
   */
  readLabels: ReadonlyMap<string, ReadLabel>
}
