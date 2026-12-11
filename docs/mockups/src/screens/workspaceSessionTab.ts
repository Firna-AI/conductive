import { nameLabel } from '../../../../src/shared/name-label'
import type { WorkspaceTab } from '../components/workspace/TabItem'
import { restackSession } from '../fixtures/mergeQueue'
import {
  linkedSession,
  newSession,
  startedSession,
  type Session,
} from '../fixtures/sessions'
import { paths } from '../paths'
import { queuePaths } from '../queuePaths'
import type { WorkspaceState } from './workspaceState'

/** A session that a state opens, and the page that its tab leads to. */
type OpenedSession = { session: Session; to: string }

/**
 * The sessions that open at the end of the tab row: the new session of +,
 * the linked session that a message of Priya opened, the empty session that
 * Cal started, and the restack session that the merge queue started for a
 * conflict.
 */
const openedSessions: Partial<Record<WorkspaceState['tab'], OpenedSession>> = {
  'new-session': { session: newSession, to: paths.sessions },
  'linked-session': { session: linkedSession, to: paths.linkedSession },
  'started-session': {
    session: startedSession,
    to: paths.orgLoginStartedSession,
  },
  'restack-session': { session: restackSession, to: queuePaths.restack },
}

/**
 * The tab of the session that the state opens at the end of the row, shown
 * and selected, or nothing when the state opens no session. A session with
 * no title shows Untitled.
 */
export function openedSessionTab(
  state: WorkspaceState,
): WorkspaceTab | undefined {
  const opened = openedSessions[state.tab]
  if (!opened) return undefined
  return {
    key: opened.session.key,
    kind: 'session',
    title: nameLabel(opened.session.title),
    to: opened.to,
    selected: true,
  }
}
