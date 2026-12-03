import { expect, onTestFinished } from 'vitest'

import { MACHINE_PATHS, TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { agentWorkspacePath } from '../../src/shared/agent-workspaces'
import { sessionPaths, sessionsPath } from '../../src/shared/sessions'
import { closeSockets } from '../chat/adapter-sockets.test-support'
import { CLAUDE } from '../chat/harness.test-support'
import { record, string } from '../chat/inputs'
import { OUTER_MACHINE_ORIGIN } from '../chat/integration/outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_TOKEN,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import {
  OuterFakeRunner,
  requestRunner,
} from '../chat/integration/runner-socket.test-support'
import type { QueueFixture } from '../merge-queue/queue.test-support'

export function listQueues(
  fixture: QueueFixture,
  repositoryId?: string,
  token = OUTER_TOKEN,
) {
  const url = new URL(MACHINE_PATHS.mergeQueues, OUTER_MACHINE_ORIGIN)
  if (repositoryId !== undefined)
    url.searchParams.set('repositoryId', repositoryId)
  return fixture.runtime.dispatchFetch(url.href, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export async function startQueueToolTurn(fixture: QueueFixture) {
  await fixture.db
    .prepare("UPDATE workspaces SET state = 'ready' WHERE id = ?")
    .bind(OUTER_WORKSPACE)
    .run()
  const cookie = fixture.cookies.memberCookie
  const created = await fixture.request(
    sessionsPath(OUTER_ORG, OUTER_WORKSPACE),
    {
      method: 'POST',
      headers: { Cookie: cookie },
      body: JSON.stringify({ choice: CLAUDE }),
    },
  )
  expect(created.status).toBe(201)
  const sessionId = string(record(record(await created.json()).session).id)
  const connection = await requestRunner(fixture)
  const socket = connection.webSocket
  if (!socket) throw new Error('The runner socket is missing.')
  onTestFinished(() => closeSockets(socket))
  const runner = new OuterFakeRunner(socket)
  await runner.inbox.next()
  runner.emit({ type: 'runner.ready' })
  await runner.inbox.next()
  const messageId = 'queue-tool-start'
  const sent = await fixture.request(
    sessionPaths.messages(OUTER_ORG, OUTER_WORKSPACE, sessionId),
    {
      method: 'POST',
      headers: { Cookie: cookie },
      body: JSON.stringify({
        id: messageId,
        text: 'Manage the merge queue.',
        choice: CLAUDE,
        attachmentIds: [],
      }),
    },
  )
  expect(sent.status).toBe(202)
  const command = record(await runner.inbox.next())
  expect(command.type).toBe('turn')
  const turnId = string(command.turnId)
  runner.emit({
    type: 'turn.started',
    sessionId,
    turnId,
    senderId: 'member',
    choice: CLAUDE,
    startedAt: 1,
    messageIds: [messageId],
  })
  await runner.inbox.next()
  return (
    action: 'add' | 'remove' | 'move' | 'merge',
    body: unknown,
    workspaceId?: string,
    turn: string | null = turnId,
  ) =>
    fixture.runtime.dispatchFetch(
      `${OUTER_MACHINE_ORIGIN}${agentWorkspacePath(workspaceId)}/merge-queue/${action}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OUTER_TOKEN}`,
          'Content-Type': 'application/json',
          ...(turn !== null && { [TOOL_TURN_HEADER]: turn }),
        },
        body: JSON.stringify(body),
      },
    )
}

export async function queueToolError(
  response: Awaited<ReturnType<typeof listQueues>>,
  status: number,
  code: string,
) {
  expect(response.status).toBe(status)
  const error = record(record(await response.json()).error)
  expect(error.code).toBe(code)
  return string(error.message)
}
