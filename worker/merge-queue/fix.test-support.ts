import { expect } from 'vitest'

import { readSessionResponse } from '../../src/chat/api/read-responses'
import { ACCOUNT_PATHS, agentLoginPath } from '../../src/shared/account'
import type { Agent } from '../../src/shared/generated/Agent'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import type { RunnerEvent } from '../../src/shared/generated/RunnerEvent'
import { sessionPaths, sessionsPath } from '../../src/shared/sessions'
import { CLAUDE } from '../chat/harness.test-support'
import { record } from '../chat/inputs'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import type { OuterFakeRunner } from '../chat/integration/runner-socket.test-support'
import { requireFeatureResult } from '../features/result'
import { readMergeWorkspace } from '../github/merge-access'
import { queueId } from './contracts'
import type { QueueRestack } from './fix-contracts'
import { queueFixture } from './queue.test-support'
import { queueBarState } from './read'
import {
  restackMessages,
  sessionMessages,
  sessionUpdates,
  workspaceSessions,
} from './restack-sessions.test-support'

const restack = {
  id: 'fix-this-restack',
  base: 'main',
  basePullNumber: null,
  baseHead: '896a470385279ec0a99c30b956e1b90a64569b45',
  oldBase: 'b8ba8d107d6359017c2537c03d7a2ec48c94d1d9',
}

/** The member queues the workspace, so the member sends each restack turn. */
export async function fixFixture(bundle: string) {
  const f = await queueFixture(bundle)
  try {
    expect(
      (
        await f.change('POST', OUTER_WORKSPACE, {
          cookie: f.cookies.memberCookie,
        })
      ).status,
    ).toBe(204)
    await f.db
      .prepare("UPDATE workspaces SET state = 'ready' WHERE id = ?")
      .bind(OUTER_WORKSPACE)
      .run()
    const queue = f.actor(queueId(f.scope))
    const start = async (input: Partial<QueueRestack> = {}) =>
      requireFeatureResult(
        await queue.requestMergeQueueFix(f.scope, OUTER_WORKSPACE, {
          ...restack,
          ...input,
        }),
      )
    const post = (path: string, body: unknown) =>
      f.request(path, { method: 'POST', body: JSON.stringify(body) })
    const session = async (choice = CLAUDE) => {
      const response = await post(sessionsPath(OUTER_ORG, OUTER_WORKSPACE), {
        choice,
      })
      expect(response.status).toBe(201)
      return readSessionResponse(await response.json()).session
    }
    /** A request of the member, who queued the workspace. */
    const asMember = (path: string, method: string, body: object = {}) =>
      f.request(path, {
        method,
        headers: { Cookie: f.cookies.memberCookie },
        body: JSON.stringify(body),
      })
    /** Saves a model preference of the member. */
    const saveMemberChoice = (path: string, choice: AgentChoice | null) =>
      asMember(path, 'PUT', { choice })
    return {
      ...f,
      queue,
      start,
      post,
      session,
      stop: (sessionId: string, turnId: string) =>
        post(sessionPaths.interrupt(OUTER_ORG, OUTER_WORKSPACE, sessionId), {
          turnId,
        }),
      close: (sessionId: string) =>
        post(sessionPaths.close(OUTER_ORG, OUTER_WORKSPACE, sessionId), {
          stopRunningTurn: false,
        }),
      /** Saves the merge queue model of the member, or clears it with null. */
      mergeQueueModel: (choice: AgentChoice | null) =>
        saveMemberChoice(ACCOUNT_PATHS.mergeQueueModel, choice),
      /** Saves the default model of the member, for new workspaces. */
      defaultModel: (choice: AgentChoice) =>
        saveMemberChoice(ACCOUNT_PATHS.defaultModel, choice),
      /** Saves the model favourites of the member. */
      favourites: (favourites: readonly AgentChoice[]) =>
        asMember(ACCOUNT_PATHS.favourites, 'PUT', { favourites }),
      /** Removes each agent login of the member. */
      removeLogins: async () => {
        for (const agent of ['claude', 'codex'] as const) {
          const removed = await asMember(agentLoginPath(agent), 'DELETE')
          expect(removed.status).toBe(204)
        }
      },
      /** Saves an API key login of the member for `agent`. */
      saveLogin: async (agent: Agent) => {
        const saved = await asMember(agentLoginPath(agent), 'PUT', {
          agent,
          kind: 'api-key',
          secret: `member-${agent}-key`,
        })
        expect(saved.status).toBe(200)
      },
      sessions: () => workspaceSessions(f.request, OUTER_WORKSPACE),
      messages: (sessionId: string) =>
        sessionMessages(f.request, OUTER_WORKSPACE, sessionId),
      sessionUpdates: (sessionId: string) =>
        sessionUpdates(f.request, OUTER_WORKSPACE, sessionId),
      restacks: () => restackMessages(f.request, OUTER_WORKSPACE),
      bar: async () =>
        queueBarState(
          f.db,
          await readMergeWorkspace(f.db, OUTER_ORG, OUTER_WORKSPACE, 'owner'),
        ),
    }
  } catch (error) {
    await f.dispose()
    throw error
  }
}

/** The runner sends the event, and its inbox waits for the confirm. */
async function confirmed(runner: OuterFakeRunner, event: RunnerEvent) {
  const { eventNumber } = runner.emit(event)
  for (;;) {
    const reply = record(await runner.inbox.next())
    if (reply.type === 'confirm' && reply.throughEventNumber === eventNumber)
      return
  }
}

/** The runner starts a turn, and the workspace confirms the event. */
export function startTurn(
  runner: OuterFakeRunner,
  turn: Omit<Extract<RunnerEvent, { type: 'turn.started' }>, 'type'>,
) {
  return confirmed(runner, { type: 'turn.started', ...turn })
}

/** The runner finishes a turn, and the workspace confirms the event. */
export function finishTurn(
  runner: OuterFakeRunner,
  sessionId: string,
  turnId: string,
  messageIds: string[],
) {
  return confirmed(runner, {
    type: 'turn.completed',
    sessionId,
    turnId,
    state: 'finished',
    durationMs: 1,
    files: [],
    omittedFileCount: 0,
    userMessageIds: messageIds,
  })
}
