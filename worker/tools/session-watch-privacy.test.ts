import { afterEach, beforeAll, expect, it } from 'vitest'

import {
  agentSessionMessagesPath,
  agentSessionPath,
  agentSessionPaths,
  agentSessionTranscriptPath,
  agentSessionsPath,
} from '../../src/shared/agent-session-paths.test-support'
import { sessionLink } from '../../src/shared/session-link'
import { outerWorkerBundle } from '../chat/integration/outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
  OTHER_WORKSPACE,
  OTHER_TOKEN,
} from '../chat/integration/outer-seed.test-support'
import { record, string } from '../chat/inputs'
import {
  agentWriteFixture,
  type AgentWriteFixture,
} from '../features/agent-session-writes.test-support'
import { machineRead } from './session-management.test-support'

let bundle: string
let fixture: AgentWriteFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})
afterEach(async () => {
  await fixture?.dispose()
})

async function reply(
  response: { status: number; json: () => Promise<unknown> },
  status = 200,
) {
  expect(response.status).toBe(status)
  return record(await response.json())
}

it('keeps a pending watch out of write replies, summaries and the transcript', async () => {
  const active = (fixture = await agentWriteFixture(bundle))
  const target = await active.createSession(OTHER_WORKSPACE)
  const runner = await active.connect(OTHER_WORKSPACE, OTHER_TOKEN)
  const turnId = await active.start(
    OTHER_WORKSPACE,
    target,
    runner,
    'member',
    active.cookies.memberCookie,
  )
  const watch = await reply(
    await active.post(agentSessionPaths.watch(OTHER_WORKSPACE, target), {
      turnId,
    }),
  )
  expect(watch.state).toBe('watching')
  const source = active.sourceSessionId
  const sessions = await active.browserSessions()
  expect(
    sessions.find(({ id }) => id === source)?.waitingWatches,
  ).toMatchObject([
    { watchId: watch.watchId, watchedWorkspaceId: OTHER_WORKSPACE },
  ])

  const send = () =>
    active.post(agentSessionMessagesPath(undefined, source), {
      text: 'Check the calling session.',
      requestId: 'send-while-waiting',
    })
  const sent = await reply(await send(), 202)
  expect(record(sent.session).id).toBe(source)
  expect(sent.session).not.toHaveProperty('waitingWatches')
  expect(await reply(await send(), 202)).toEqual(sent)
  const created = await reply(await active.post(agentSessionsPath(), {}), 201)
  expect(record(created.session)).not.toHaveProperty('waitingWatches')

  const listed = await reply(await machineRead(active, agentSessionsPath()))
  if (!Array.isArray(listed.sessions))
    throw new Error('The session list is missing.')
  const summary = listed.sessions.map(record).find(({ id }) => id === source)
  expect(summary?.id).toBe(source)
  expect(summary).not.toHaveProperty('waitingWatches')
  const got = await reply(
    await machineRead(active, agentSessionPath(undefined, source)),
  )
  expect(record(got.session).id).toBe(source)
  expect(got.session).not.toHaveProperty('waitingWatches')

  const read = await reply(
    await machineRead(
      active,
      `${agentSessionTranscriptPath(undefined, source)}?detail=full`,
    ),
  )
  expect(read.session).toEqual({
    id: source,
    link: sessionLink(
      active.env.APP_ORIGIN,
      OUTER_ORG,
      OUTER_WORKSPACE,
      source,
    ),
  })
  expect(read.markdown).toContain('Check the calling session.')
  expect(read.markdown).not.toContain('Waiting for a turn')
  expect(read.markdown).not.toContain(string(record(watch.session).link))
})
