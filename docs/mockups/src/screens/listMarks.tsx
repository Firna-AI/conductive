import type { ReactNode } from 'react'
import type { TreeState } from '../components/files/FilesPanel'
import { listMarkTables } from '../listMarkPaths'
import { WorkspaceLinks } from './workspaceLinks'
import { listsShow } from './workspaceSandbox'
import { isNew } from './workspaceTabs'
import type { WorkspaceState } from './workspaceState'

/**
 * Whether All files and Changes show the mark of a newer list: a spinner
 * on their tabs, and a quiet row above the shown list, as
 * `app/files/changes/updating` shows. The saved lists show it while the
 * sandbox starts, and
 * while the runner that connected owes its first full lists, also after
 * Ready. A new workspace has no saved lists, so the wait of its first start
 * takes their place. A stopped sandbox and one with an error show no mark,
 * because no newer list comes until a start. A Restart keeps the sandbox
 * ready, so only the state of the lists shows the mark then.
 */
export function listsUpdating(state: WorkspaceState): boolean {
  if (!listsShow(state)) return false
  if (state.sandbox === 'starting') return true
  return state.sandbox === 'ready' && state.listUpdates === 'due'
}

/**
 * The list of Changes after a failed read of the files, as
 * `app/files/changes/unavailable` shows: the saved rows under a notice, or
 * none for a new workspace, which saved no list. The notice of a failed
 * repair of Changes takes the place of this notice, because one list shows
 * one notice.
 */
export function changesListOf(state: WorkspaceState): TreeState | undefined {
  if (state.listUpdates !== 'changes-unavailable') return undefined
  if (state.lostUpdate !== 'none') return undefined
  return isNew(state) ? 'none' : 'saved'
}

/**
 * The pages that the links to All files and Changes open in the state of
 * their marks, so that the reader keeps the state. Each other state keeps
 * the standard pages.
 */
export function listMarkTable(
  state: WorkspaceState,
): ReadonlyMap<string, string> | undefined {
  if (state.listUpdates === 'changes-unavailable') {
    return isNew(state) ? listMarkTables.unsaved : listMarkTables.saved
  }
  if (!listsUpdating(state)) return undefined
  return state.sandbox === 'starting'
    ? listMarkTables.starting
    : listMarkTables.updating
}

/**
 * The links of a workspace screen in its state: the pages of the large
 * branch while its lists are limited, or else the pages of the marks of
 * its lists, as `WorkspaceLinks` says.
 */
export function WorkspaceStateLinks(props: {
  state: WorkspaceState
  children: ReactNode
}) {
  return (
    <WorkspaceLinks
      lists={props.state.lists}
      marks={listMarkTable(props.state)}
    >
      {props.children}
    </WorkspaceLinks>
  )
}
