import { expect, it } from 'vitest'

import { providerForAccount } from '../sandbox/client'
import { createInput } from '../sandbox/instabox/client.test-support'
import { FakeInstabox } from '../test-support/fake-instabox'
import { TEST_TIME } from '../test-support/harness'
import { setupBackendTests } from './backend-test-hooks'
import type { DurableLifecycleState } from './durable-types'
import { nativeWorkspaceStorage } from './platform-storage'
import { readSavedScript } from './saved-script'
import { StartJobRecords } from './start-job-records'
import { serializeStartJob } from './start-job-codec'
import { START_JOB_KEY } from './start-storage'
import type { WorkspaceStartJob } from './start-types'

const fixtureForTest = setupBackendTests()

it('records each part of a retried create in its own step, and a part that throws as failed', async () => {
  const fixture = fixtureForTest()
  const server = new FakeInstabox()
  const env = {
    ...fixture.runtime.env,
    SANDBOX_PROVIDER_ACCOUNTS: JSON.stringify({
      instabox: {
        kind: 'instabox',
        apiKey: server.apiKey,
        baseSnapshotId: 'sn_base',
      },
    }),
  }
  const storage = nativeWorkspaceStorage(
    fixture.harness.native.actor('record-parts').api.storage,
  )
  const clock = { at: TEST_TIME }
  const records = new StartJobRecords(env, storage, () => clock.at)
  // The records copy the kind of the job into each row, but no code under
  // test branches on it. A resume job needs no admission, and the test
  // calls the create itself.
  const job: WorkspaceStartJob = {
    providerAccount: 'instabox',
    workspaceId: 'parts-workspace',
    orgId: fixture.org.id,
    kind: 'resume',
    imageName: null,
    startupScript: readSavedScript(''),
    environmentCiphertext: null,
    defaultBranch: 'main',
    turnId: 'parts-turn',
    attempt: 'parts-attempt',
    phase: 'machine',
    processId: null,
    stdoutOffset: 0,
    stderrOffset: 0,
  }
  const state: DurableLifecycleState = {
    workspaceId: job.workspaceId,
    orgId: job.orgId,
    state: 'starting',
    start: null,
    pendingFirstMessage: null,
    lastActivityAt: TEST_TIME,
    runningSessions: [],
    runnerConnected: false,
    stoppedAt: null,
    nextDiskKeepaliveAt: null,
    error: null,
  }
  await storage.put('job', START_JOB_KEY, serializeStartJob(job))
  await records.jobBegan(job)
  // The create request reply moves the clock, so each part gets its own
  // times, and each save comes later than the end of every part.
  const fetch = async (request: Request) => {
    const response = await server.fetch(request)
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname === '/v1/machines'
    )
      clock.at += 10
    return response
  }
  const provider = () => providerForAccount(records.env, fetch, 'instabox')

  server.stillBooting = true
  const first = await records.begin(TEST_TIME)
  await expect(provider().create(createInput)).rejects.toMatchObject({
    status: 503,
  })
  clock.at += 5
  await first.end()
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  machine.ready = true
  clock.at = TEST_TIME + 100
  const second = await records.begin(TEST_TIME + 100)
  await provider().create(createInput)
  clock.at += 5
  await second.end()
  await records.jobEnded(job, 'done')
  await records.send(state, async (statements) => {
    if (statements.length) await env.DB.batch([...statements])
  })

  const rows = (
    await env.DB.prepare(
      `SELECT step, started_at AS startedAt, ended_at AS endedAt, outcome
       FROM job_steps
       WHERE job_id = ? AND step LIKE 'computer:request:%' ORDER BY step`,
    )
      .bind(job.attempt)
      .all()
  ).results
  const row = (
    step: string,
    startedAt: number,
    endedAt: number,
    outcome: string,
  ) => ({ step, startedAt, endedAt, outcome })
  const T = TEST_TIME
  expect(rows).toEqual([
    row('computer:request:boot', T + 10, T + 10, 'failed'),
    row('computer:request:boot:2', T + 110, T + 110, 'done'),
    row('computer:request:disk:2', T + 110, T + 110, 'done'),
    row('computer:request:dispatch', T, T + 10, 'done'),
    row('computer:request:dispatch:2', T + 100, T + 110, 'done'),
    row('computer:request:environment:2', T + 110, T + 110, 'done'),
    row('computer:request:snapshot', T, T, 'done'),
    row('computer:request:snapshot:2', T + 100, T + 100, 'done'),
  ])
})
