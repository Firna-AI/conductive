import { nameLabel } from '../../../../src/shared/name-label'
import type { MenuEntryData } from '../entries/components/common/menuEntries'
import type { WorkspaceTab } from '../components/workspace/TabItem'
import { historyEntry } from '../components/workspace/WorkspaceTabs'
import { watchChecksSession } from '../fixtures/sessions'
import { paths } from '../paths'
import type { WorkspaceState } from './workspaceState'

/**
 * The tab of the closed session that its wake-up opened again. It comes
 * back as the last tab of the row, as a session that the history reopens
 * does. Its own tab state shows it, with the wake-up line that starts its
 * turn. While the first session shows, it comes back beside it: the shown
 * tab stays, and the tab shows that its agent works. Each other state draws
 * no such tab.
 */
export function reopenedTab(state: WorkspaceState): WorkspaceTab | undefined {
  const shown = state.tab === 'reopened-session'
  const beside = state.conversation === 'wake-up-reopened-other-tab'
  if (!shown && !beside) return undefined
  const { key, title } = watchChecksSession
  return {
    key,
    kind: 'session',
    title: nameLabel(title),
    to: paths.wakeUpReopened,
    selected: shown,
    running: beside,
  }
}

/**
 * The entries of the session history that come before the others: the
 * closed session that waits for its wake-up, before the wake-up opens it
 * again. It closed last, so it comes first. Each other state adds none.
 */
export function wakeUpHistory(state: WorkspaceState): readonly MenuEntryData[] {
  return state.conversation === 'wake-up-reopen-history'
    ? [historyEntry(watchChecksSession)]
    : []
}
