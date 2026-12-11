import { expect } from 'vitest'

import { readSessions } from '../../src/chat/api/read-responses'
import { readNewestStoredEvents } from '../../src/chat/api/read-workspace'
import { chatHistoryPath } from '../../src/shared/events'
import { sessionPaths, sessionsPath } from '../../src/shared/sessions'
import { OUTER_ORG } from '../chat/integration/outer-seed.test-support'
import type { OuterRuntime } from '../chat/integration/outer-runtime.test-support'

type Request = OuterRuntime['request']

/** The title that the queue gives each session of a restack turn. */
const RESTACK_TITLE = /^Restack #\d+$/

/**
 * The open sessions of a workspace, then its closed sessions. The clock of
 * the test workspace object stands still, so sessions of one kind have no
 * fixed order.
 */
export async function workspaceSessions(request: Request, workspaceId: string) {
  const response = await request(sessionsPath(OUTER_ORG, workspaceId))
  expect(response.status).toBe(200)
  const { sessions, history } = readSessions(await response.json())
  return [...sessions, ...history]
}

/** The newest stored events of one session, oldest first. */
async function sessionHistory(
  request: Request,
  workspaceId: string,
  sessionId: string,
) {
  const response = await request(
    chatHistoryPath(OUTER_ORG, workspaceId, sessionId),
  )
  expect(response.status).toBe(200)
  return readNewestStoredEvents(await response.json())
}

/** The accepted messages of one session, oldest first. */
export async function sessionMessages(
  request: Request,
  workspaceId: string,
  sessionId: string,
) {
  const { envelopes } = await sessionHistory(request, workspaceId, sessionId)
  return envelopes.flatMap(({ event }) =>
    event?.type === 'message.accepted' ? [event.message] : [],
  )
}

/**
 * Each record of one session that a stored `session.updated` gave, oldest
 * first. The read checks that it holds the whole history of the session.
 */
export async function sessionUpdates(
  request: Request,
  workspaceId: string,
  sessionId: string,
) {
  const history = await sessionHistory(request, workspaceId, sessionId)
  expect(history.nextBeforeEventNumber).toBeNull()
  return history.envelopes.flatMap(({ event }) =>
    event?.type === 'session.updated' ? [event.session] : [],
  )
}

/** The messages of the restack sessions of a workspace. */
export async function restackMessages(request: Request, workspaceId: string) {
  const restacks = (await workspaceSessions(request, workspaceId)).filter(
    ({ title }) => title !== null && RESTACK_TITLE.test(title),
  )
  const messages = await Promise.all(
    restacks.map(({ id }) => sessionMessages(request, workspaceId, id)),
  )
  return messages.flat()
}

/** Stops the turn that runs in a session of the workspace. */
export async function stopRunningTurn(request: Request, workspaceId: string) {
  const running = (await workspaceSessions(request, workspaceId)).find(
    ({ activeTurnId }) => activeTurnId !== null,
  )
  if (!running?.activeTurnId)
    throw new Error('The queue did not send a restack turn.')
  const response = await request(
    sessionPaths.interrupt(OUTER_ORG, workspaceId, running.id),
    { method: 'POST', body: JSON.stringify({ turnId: running.activeTurnId }) },
  )
  expect(response.status).toBe(200)
}
