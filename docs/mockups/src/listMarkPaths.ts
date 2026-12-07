import { paths } from './paths'

/**
 * The catalogue paths of All files and Changes with the marks of the state
 * of their lists: while a newer list can come, after Ready and while the
 * sandbox starts, and after a failed read of the files, with saved lists or
 * with none.
 */
export const listMarkPaths = {
  allUpdating: 'app/files/updating',
  allUpdatingStarting: 'app/files/updating/starting',
  changesUpdating: 'app/files/changes/updating',
  changesUpdatingStarting: 'app/files/changes/updating/starting',
  allSaved: 'app/chat/unavailable-files/saved-list',
  allUnsaved: 'app/chat/unavailable-files/no-list',
  changesSaved: 'app/files/changes/unavailable',
  changesUnsaved: 'app/files/changes/unavailable/no-list',
} as const

/** The pages that the links to All files and Changes open in one state. */
function listPages(all: string, changes: string): ReadonlyMap<string, string> {
  return new Map([
    [paths.filesAll, all],
    [paths.filesChanges, changes],
  ])
}

/**
 * The page of All files and of Changes in each state of their marks.
 * `WorkspaceScreen` gives the table of its state to `ScreenLink` through
 * `LinkPages`, so the tabs of the lists, the back links and the Files tab
 * of a phone, and the palette keep the state. A link to any other page
 * keeps its page, such as a diff or the Checks tab.
 */
export const listMarkTables = {
  updating: listPages(listMarkPaths.allUpdating, listMarkPaths.changesUpdating),
  starting: listPages(
    listMarkPaths.allUpdatingStarting,
    listMarkPaths.changesUpdatingStarting,
  ),
  saved: listPages(listMarkPaths.allSaved, listMarkPaths.changesSaved),
  unsaved: listPages(listMarkPaths.allUnsaved, listMarkPaths.changesUnsaved),
} as const
