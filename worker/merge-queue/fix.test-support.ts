import { expect } from 'vitest'

import { readSessionResponse } from '../../src/chat/api/read-responses'
import { ACCOUNT_PATHS } from '../../src/shared/account'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import { sessionPaths, sessionsPath } from '../../src/shared/sessions'
import { CLAUDE } from '../chat/harness.test-support'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { requireFeatureResult } from '../features/result'
import { readMergeWorkspace } from '../github/merge-access'
import { queueId } from './contracts'
import type { QueueRestack } from './fix-contracts'
import { queueFixture } from './queue.test-support'
import { queueBarState } from './read'
import {
  restackMessages,
  sessionMessages,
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
    /** Saves a model preference of the member, who queued the workspace. */
    const saveMemberChoice = (path: string, choice: AgentChoice | null) =>
      f.request(path, {
        method: 'PUT',
        headers: { Cookie: f.cookies.memberCookie },
        body: JSON.stringify({ choice }),
      })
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
      sessions: () => workspaceSessions(f.request, OUTER_WORKSPACE),
      messages: (sessionId: string) =>
        sessionMessages(f.request, OUTER_WORKSPACE, sessionId),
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
