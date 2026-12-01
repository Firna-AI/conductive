import { wakeUpTexts } from '../../../docs/mockups/src/fixtures/wakeUps'
import type { WorkspaceEvent } from '../../shared/events'
import { FAKE_IDS, fakeUser } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import type { DevBackend } from './backend'

/** The wait after the page opens, before the wake-up comes due. */
const DUE_AFTER_MS = 4_000

/**
 * With `conversation=wake-up-reopened`, the wake-up of the closed session
 * `proxy-timeouts` of `checkout-autocomplete` comes due a few seconds after
 * the page opens. The fake then opens the session again, adds the wake-up
 * line, and starts its turn, as the Worker does (wake-up decision 7 D). So
 * its tab comes back at the end of the row from the live events, and the
 * shown tab stays.
 */
export function seedWakeUpReopen(
  backend: DevBackend,
  conversation: string | undefined,
): void {
  if (conversation !== 'wake-up-reopened') return
  const record = workspaceFixtures().sessions.history.find(
    (session) => session.id === 'proxy-timeouts',
  )
  if (!record) return
  window.setTimeout(() => {
    const at = { sessionId: record.id, turnId: 'turn-wake-up' }
    const messageId = 'session-wake-up:proxy-checks'
    const events: WorkspaceEvent[] = [
      {
        type: 'session.updated',
        session: {
          ...record,
          closedAt: null,
          activeTurnId: at.turnId,
          activeTurnStartedAt: backend.now(),
        },
      },
      {
        type: 'session.wake-up-fired',
        sessionId: record.id,
        wakeUpId: 'proxy-checks',
        messageId,
        turnId: at.turnId,
        text: wakeUpTexts.checks,
      },
      {
        ...at,
        type: 'turn.started',
        senderId: fakeUser.id,
        choice: record.choice,
        startedAt: backend.now(),
        messageIds: [messageId],
      },
      {
        ...at,
        type: 'tool.updated',
        tool: {
          id: 'checks-read',
          kind: 'run',
          target: 'gh pr checks 482',
          detail: null,
          omittedDetailBytes: 0,
          state: 'running',
        },
      },
    ]
    for (const event of events) backend.emit(FAKE_IDS.workspace, event)
  }, DUE_AFTER_MS)
}
