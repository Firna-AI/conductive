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
  const job: WorkspaceStartJob = {
    providerAccount: 'instabox',
    workspaceId: 'parts-workspace',
    orgId: fixture.org.id,
    kind: 'create',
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
  const provider = () =>
    providerForAccount(records.env, server.fetch, 'instabox')

  server.stillBooting = true
  const first = await records.begin(TEST_TIME)
  await expect(provider().create(createInput)).rejects.toMatchObject({
    status: 503,
  })
  await first.end()
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  machine.ready = true
  clock.at = TEST_TIME + 100
  const second = await records.begin(TEST_TIME + 100)
  await provider().create(createInput)
  await second.end()
  await records.jobEnded(job, 'done')
  await records.send(state, async (statements) => {
    if (statements.length) await env.DB.batch([...statements])
  })

  const rows = (
    await env.DB.prepare(
      `SELECT step, started_at AS startedAt, outcome FROM job_steps
       WHERE job_id = ? AND step LIKE 'computer:request:%' ORDER BY step`,
    )
      .bind(job.attempt)
      .all()
  ).results
  expect(rows).toEqual([
    { step: 'computer:request:boot', startedAt: TEST_TIME, outcome: 'failed' },
    {
      step: 'computer:request:boot:2',
      startedAt: TEST_TIME + 100,
      outcome: 'done',
    },
    {
      step: 'computer:request:disk:2',
      startedAt: TEST_TIME + 100,
      outcome: 'done',
    },
    {
      step: 'computer:request:dispatch',
      startedAt: TEST_TIME,
      outcome: 'done',
    },
    {
      step: 'computer:request:dispatch:2',
      startedAt: TEST_TIME + 100,
      outcome: 'done',
    },
    {
      step: 'computer:request:environment:2',
      startedAt: TEST_TIME + 100,
      outcome: 'done',
    },
    {
      step: 'computer:request:snapshot',
      startedAt: TEST_TIME,
      outcome: 'done',
    },
    {
      step: 'computer:request:snapshot:2',
      startedAt: TEST_TIME + 100,
      outcome: 'done',
    },
  ])
})
