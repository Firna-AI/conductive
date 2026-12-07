import { listStates } from '../fixtures/limitedFiles'

/**
 * The parts of the workspace state that shape the file lists: the limits
 * that the runner puts on the reports of a large branch, and the state of
 * each list at the workspace. `workspaceState.ts` adds them to the state of
 * the screen as optional properties.
 */
export const listsStateProperties = {
  /**
   * The lists of All files and Changes: limited, or complete, as without
   * this property. The limited lists belong to a branch with 68,412 files
   * and folders that changes 2,243 files. All files keeps 50,000 entries and
   * Changes keeps 1,000 files. Each list shows a notice of what it leaves
   * out, and the summary and the tab of Changes count the whole change.
   * `tree` and `lostUpdate` add the notices of a list that is not the
   * latest one beside them. The property is optional, because the parts
   * that take the whole state, such as `FilesContent`, then keep the props
   * of every earlier state, so Mokly's Changes lists no earlier screen.
   */
  lists: { enum: listStates },
  /**
   * The state of the lists at the workspace: `due` while the runner that
   * connected still owes its first full lists, also after the header shows
   * Ready. Then both lists show the mark of a newer list.
   * `changes-unavailable` follows a failed read of the files, which `tree`
   * gives for All files: Changes keeps its saved rows under a notice, or
   * says that its list is unavailable when a new workspace saved none.
   * While the sandbox starts, the lists show the mark without this
   * property. The property is optional for the same reason as `lists`.
   */
  listUpdates: { enum: ['due', 'changes-unavailable'] },
} as const
