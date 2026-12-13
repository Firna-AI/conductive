import { expect, it } from 'vitest'

import { sent } from '../sandbox/instabox/client.test-support'
import { readSnapshotRecord } from '../sandbox/instabox/snapshot-data'
import type { FakeInstabox } from '../test-support/fake-instabox'
import { setupBackendTests } from './backend-test-hooks'
import { SNAPSHOT_DONE_LOG, SNAPSHOT_START_LOG } from './build-command-data'
import { readBuild, readBuildJob } from './build-data'
import { advanceImageBuild } from './image-builds'
import { finishImageBuild } from './image-test-support'
import { startInstaboxBuild } from './instabox-build.test-support'
import { readOrgImage } from './org-image-data'

const fixtureForTest = setupBackendTests()
const MACHINE_ID = 'sandbox-one'
const MACHINE_PATH = `/v1/machines/${MACHINE_ID}`
const STOP_PATH = `${MACHINE_PATH}/stop`
const SAVE_PATH = `${MACHINE_PATH}/snapshots`

async function expectPublishedImage(
  fixture: ReturnType<typeof fixtureForTest>,
  id: string,
  server: FakeInstabox,
) {
  const { images, org } = fixture
  const db = images.env.DB
  const { build, log } = await readBuild(db, org.id, id)
  expect(build.state).toBe('succeeded')
  const job = await readBuildJob(db, org.id, id)
  expect(job.phase).toBe('done')
  if (job.snapshotName === null) throw new Error('Missing snapshot name.')
  expect(await readOrgImage(db, org.id, 'instabox')).toMatchObject({
    imageBuildId: id,
    imageName: job.snapshotName,
  })
  expect(await readSnapshotRecord(db, 'instabox', job.snapshotName)).toEqual({
    sourceSandboxId: MACHINE_ID,
    snapshotId: 'sn_1',
    state: 'ready',
  })
  expect(
    sent(server, 'POST', SAVE_PATH).map(({ request }) =>
      request.headers.get('Idempotency-Key'),
    ),
  ).toEqual([expect.stringMatching(/^[^\s,]+$/u)])
  expect(sent(server, 'DELETE', MACHINE_PATH)).toHaveLength(1)
  expect(server.machines.has(MACHINE_ID)).toBe(false)
  expect(
    log
      .map(({ text }) => text)
      .filter(
        (text) => text === SNAPSHOT_START_LOG || text === SNAPSHOT_DONE_LOG,
      ),
  ).toEqual([SNAPSHOT_START_LOG, SNAPSHOT_DONE_LOG])
}

it('waits for a slow Instabox stop, then saves and publishes the image', async () => {
  const fixture = fixtureForTest()
  const { images, org } = fixture
  const db = images.env.DB
  const { id, server } = await startInstaboxBuild(fixture)
  server.operations.states = ['running']
  await advanceImageBuild(images, org.id, id)

  const job = await readBuildJob(db, org.id, id)
  expect(job).toMatchObject({
    phase: 'snapshot',
    snapshotName: expect.stringMatching(/\S/u),
    providerRetry: { failures: 1, retryAt: expect.any(Number) },
  })
  const retryAt = job.providerRetry?.retryAt
  if (job.snapshotName === null || retryAt == null)
    throw new Error('Missing snapshot name or retry time.')
  expect(await readSnapshotRecord(db, 'instabox', job.snapshotName)).toEqual({
    sourceSandboxId: MACHINE_ID,
    snapshotId: null,
    state: 'pending',
  })
  expect(sent(server, 'POST', STOP_PATH)).toHaveLength(1)
  expect(sent(server, 'POST', SAVE_PATH)).toHaveLength(0)
  const machine = server.machines.get(MACHINE_ID)
  expect(machine?.state).toBe('stopping')
  if (!machine?.operationId) throw new Error('Missing stop operation.')

  await fixture.setTime(retryAt)
  await advanceImageBuild(images, org.id, id)
  expect(await readBuildJob(db, org.id, id)).toMatchObject({
    phase: 'snapshot',
    snapshotName: job.snapshotName,
    providerRetry: { failures: 1, retryAt: null },
  })
  expect(sent(server, 'POST', SAVE_PATH)).toHaveLength(0)

  server.operations.states = []
  server.operations.read(machine.operationId)
  await finishImageBuild(fixture, id)
  await expectPublishedImage(fixture, id, server)
})

it('publishes the image after a fast Instabox stop without reading the machine', async () => {
  const fixture = fixtureForTest()
  const { images, org } = fixture
  const { id, server } = await startInstaboxBuild(fixture)
  await advanceImageBuild(images, org.id, id)
  expect(await readBuildJob(images.env.DB, org.id, id)).toMatchObject({
    phase: 'publish',
  })
  expect(server.machines.get(MACHINE_ID)?.state).toBe('stopped')
  const reads = sent(server, 'GET', MACHINE_PATH).length
  const updates = sent(server, 'PATCH', MACHINE_PATH).length

  await finishImageBuild(fixture, id)
  await expectPublishedImage(fixture, id, server)
  expect(sent(server, 'GET', MACHINE_PATH)).toHaveLength(reads)
  expect(sent(server, 'PATCH', MACHINE_PATH)).toHaveLength(updates)
})

it('fails a build when its Instabox machine breaks during the save', async () => {
  const fixture = fixtureForTest()
  const { images, org } = fixture
  const db = images.env.DB
  const { id, server } = await startInstaboxBuild(fixture)
  server.operations.states = ['running']
  await advanceImageBuild(images, org.id, id)
  const job = await readBuildJob(db, org.id, id)
  expect(job).toMatchObject({
    phase: 'snapshot',
    snapshotName: expect.stringMatching(/\S/u),
    providerRetry: { failures: 1, retryAt: expect.any(Number) },
  })
  const retryAt = job.providerRetry?.retryAt
  const machine = server.machines.get(MACHINE_ID)
  if (retryAt == null || !machine)
    throw new Error('Missing save retry or build machine.')
  await fixture.setTime(retryAt)
  machine.state = 'error'
  machine.operationId = null
  server.operations.states = []

  await advanceImageBuild(images, org.id, id)
  expect(await readBuildJob(db, org.id, id)).toMatchObject({
    state: 'failed',
    phase: 'done',
    providerRetry: null,
  })
  expect((await readBuild(db, org.id, id)).build.error).toBe(
    'The cloud computer image could not build. Check the log and try again.',
  )
})
