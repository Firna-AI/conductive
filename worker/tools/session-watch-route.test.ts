import { afterAll, beforeAll, expect, it, vi } from 'vitest'

import { agentSessionPaths } from '../../src/shared/agent-session-paths.test-support'
import { sessionLink } from '../../src/shared/session-link'
import { createHarness, type TestHarness } from '../test-support/harness'
import { toolSessionWorkspace } from './session-access'
import { TOOL_TEST_ORIGIN, TOOL_TEST_TURN, toolFixture } from './test-support'

let harness: TestHarness

beforeAll(async () => {
  harness = await createHarness()
})
afterAll(async () => {
  await harness.dispose()
})

it('logs a failed waiting write and returns the registered watch', async () => {
  const fixture = await toolFixture(harness)
  const workspace = await toolSessionWorkspace(
    fixture.db,
    'org-a',
    'teammate-workspace',
    harness.env.APP_ORIGIN,
  )
  const session = {
    id: 'watched-session',
    link: sessionLink(
      harness.env.APP_ORIGIN,
      'org-a',
      workspace.id,
      'watched-session',
    ),
  }
  const caller = {
    workspaceId: 'calling-workspace',
    sessionId: 'calling-session',
    turnId: TOOL_TEST_TURN,
    senderUserId: 'teammate',
    stopNonce: 'captured-stop',
  }
  const calledAt = 1000
  fixture.setTime(calledAt)
  fixture.services.callingWatchTurn.mockResolvedValue(caller)
  fixture.services.watchSession.mockImplementation(async () => {
    fixture.setTime(calledAt + 1)
    return {
      workspace,
      session,
      state: 'watching',
      watchId: 'registered-watch',
      turnId: 'watched-turn',
    }
  })
  fixture.services.recordSessionWatchWaiting.mockRejectedValue(
    new Error('Write failed.'),
  )
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  try {
    const response = await fixture.request(
      { method: 'POST', body: '{}' },
      `${TOOL_TEST_ORIGIN}${agentSessionPaths.watch(workspace.id, session.id)}`,
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      workspace,
      session,
      state: 'watching',
      watchId: 'registered-watch',
      turnId: 'watched-turn',
    })
    expect(fixture.services.watchSession).toHaveBeenCalledExactlyOnceWith({
      orgId: 'org-a',
      workspaceId: workspace.id,
      sessionId: session.id,
      caller,
    })
    expect(
      fixture.services.recordSessionWatchWaiting,
    ).toHaveBeenCalledExactlyOnceWith({
      caller,
      watchId: 'registered-watch',
      watchedWorkspaceId: workspace.id,
      watchedSession: session,
      watchedTurnId: 'watched-turn',
      createdAt: calledAt,
    })
    expect(warning).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'session_watch_waiting_write_failed',
      }),
    )
  } finally {
    warning.mockRestore()
  }
})
