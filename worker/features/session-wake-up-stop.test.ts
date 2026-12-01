import { afterEach, beforeAll, expect, it } from 'vitest'

import { agentSessionPaths } from '../../src/shared/agent-session-paths'
import { chatHistoryPath } from '../../src/shared/events'
import { sessionPaths } from '../../src/shared/sessions'
import { sessionWakeUpPaths } from '../../src/shared/wake-up-paths'
import { readNewestStoredEvents } from '../../src/chat/api/read-workspace'
import { array } from '../chat/agent-events'
import { record } from '../chat/inputs'
import { outerWorkerBundle } from '../chat/integration/outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { DEVICE_TEST_NOW } from '../devices/clock.test-support'
import {
  agentWriteFixture,
  type AgentWriteFixture,
} from './agent-session-writes.test-support'
import { endCallingTurn, scheduleWakeUp } from './session-wake-up.test-support'

let bundle: string
let fixture: AgentWriteFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})
afterEach(async () => {
  await fixture?.dispose()
  fixture = undefined
})

type StopMode = 'browser Stop' | 'stop_session' | 'close with Stop'

function stop(active: AgentWriteFixture, mode: StopMode, turnId: string) {
  const { sourceSessionId } = active
  if (mode === 'stop_session')
    return active.post(
      agentSessionPaths.stop(undefined, sourceSessionId),
      {},
      turnId,
    )
  const path =
    mode === 'browser Stop' ? sessionPaths.interrupt : sessionPaths.close
  return active.request(path(OUTER_ORG, OUTER_WORKSPACE, sourceSessionId), {
    method: 'POST',
    headers: { Cookie: active.cookies.memberCookie },
    body: JSON.stringify(
      mode === 'browser Stop' ? { turnId } : { stopRunningTurn: true },
    ),
  })
}

it.each([
  ['browser Stop', { requestedById: 'member' }],
  ['stop_session', { requestedBySession: { workspaceId: OUTER_WORKSPACE } }],
  ['close with Stop', { requestedById: 'member' }],
] as const)(
  'cancels only the current turn’s wake-ups through %s and carries their IDs in the stop event',
  async (mode, attribution) => {
    const active = (fixture = await agentWriteFixture(bundle))
    const at = DEVICE_TEST_NOW + 60_000
    const { wakeUp: earlier } = await scheduleWakeUp(active, {
      at,
      text: 'Keep this wake-up',
    })
    await endCallingTurn(active)
    const sessionId = active.sourceSessionId
    const turnId = await active.start(
      OUTER_WORKSPACE,
      sessionId,
      active.sourceRunner,
      'owner',
      active.cookies.ownerCookie,
    )
    const { wakeUp: first } = await scheduleWakeUp(
      active,
      { at: at + 1, text: 'Drop the first' },
      turnId,
    )
    const { wakeUp: second } = await scheduleWakeUp(
      active,
      { at: at + 2, text: 'Drop the second' },
      turnId,
    )

    const response = await stop(active, mode, turnId)
    expect(response.status).toBe(200)
    expect(await active.sourceRunner.inbox.next()).toMatchObject({
      type: 'interrupt',
      turnId,
    })
    const reply = await active.request(
      chatHistoryPath(OUTER_ORG, OUTER_WORKSPACE, sessionId),
    )
    const history = record(await reply.json())
    const events = array(history.events, (envelope) =>
      record(record(envelope).event),
    )
    expect(
      events.filter((event) => event.type === 'turn.stop-requested'),
    ).toMatchObject([
      {
        type: 'turn.stop-requested',
        sessionId,
        turnId,
        ...attribution,
        cancelledWakeUpIds: [first.id, second.id],
      },
    ])
    expect(
      readNewestStoredEvents(history)
        .envelopes.map(({ event }) => event)
        .filter((event) => event?.type === 'turn.stop-requested'),
    ).toMatchObject([
      { type: 'turn.stop-requested', sessionId, turnId, ...attribution },
    ])
    expect(
      events.filter((event) => event.type === 'session.wake-up-ended'),
    ).toEqual([])
    const pending = await active.request(
      sessionWakeUpPaths.list(OUTER_ORG, OUTER_WORKSPACE, sessionId),
    )
    expect(await pending.json()).toMatchObject({ wakeUps: [earlier] })
  },
)
