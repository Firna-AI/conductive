import { expect, it } from 'vitest'

import { boatRoute } from '../sandbox/routes'
import { setupBackendTests } from './backend-test-hooks'
import { SOFTWARE } from './backend-test-support'
import { readBuild, readBuildJob } from './build-data'
import { advanceImageBuild, startImageBuild } from './image-builds'
import { finishImageBuild } from './image-test-support'
import { readOrgImage } from './org-image-data'

const fixtureForTest = setupBackendTests()

async function startBuildAtPhase(
  fixture: ReturnType<typeof fixtureForTest>,
  phase: 'install' | 'snapshot',
) {
  const { images, org, user } = fixture
  const db = images.env.DB
  const id = await startImageBuild(images, {
    orgId: org.id,
    userId: user.id,
    kind: 'build',
    software: SOFTWARE,
  })
  let job = await readBuildJob(db, org.id, id)
  for (let step = 0; step < 8 && job.phase !== phase; step++) {
    await advanceImageBuild(images, org.id, id)
    job = await readBuildJob(db, org.id, id)
  }
  return { id, job }
}

it('fails a build when its Boat machine stops before install starts', async () => {
  const fixture = fixtureForTest()
  const { images, org, boat } = fixture
  const db = images.env.DB
  const { id, job } = await startBuildAtPhase(fixture, 'install')
  expect(job).toMatchObject({ phase: 'install', processId: null })

  boat.states.set('bx_1', 'archived')
  await advanceImageBuild(images, org.id, id)

  expect(await readBuildJob(db, org.id, id)).toMatchObject({
    state: 'failed',
    phase: 'done',
  })
  expect((await readBuild(db, org.id, id)).build.error).toBe(
    'The cloud computer image could not build. Check the log and try again.',
  )
  expect(boat.deletedIds).toEqual(['bx_1'])
  expect(boat.commandRequests.filter(({ detached }) => detached)).toHaveLength(
    1,
  )
  expect(await readOrgImage(db, org.id, 'boat')).toMatchObject({
    imageName: 'last-good-image',
  })
})

it('publishes without a deadline update when the Boat sandbox stops after its save began', async () => {
  const fixture = fixtureForTest()
  const { images, org, boat } = fixture
  const db = images.env.DB
  const { id, job } = await startBuildAtPhase(fixture, 'snapshot')
  expect(job).toMatchObject({ phase: 'snapshot', snapshotName: null })

  const save = boatRoute({ operation: 'saveSnapshot' })
  const fetch = images.dependencies.fetch
  images.dependencies.fetch = async (request) => {
    if (
      request.method === save.method &&
      new URL(request.url).pathname.endsWith(save.path)
    )
      return Response.json(
        { ok: false, code: 'save_in_progress' },
        { status: 409 },
      )
    return fetch(request)
  }
  try {
    await advanceImageBuild(images, org.id, id)
  } finally {
    images.dependencies.fetch = fetch
  }
  expect(await readBuildJob(db, org.id, id)).toMatchObject({
    phase: 'snapshot',
    snapshotName: expect.stringMatching(/\S/u),
  })

  boat.states.set('bx_1', 'archived')
  const deadlineUpdates = boat.deadlineIds.length
  await finishImageBuild(fixture, id)

  expect(await readBuildJob(db, org.id, id)).toMatchObject({
    state: 'succeeded',
    phase: 'done',
  })
  expect(await readOrgImage(db, org.id, 'boat')).toMatchObject({
    imageBuildId: id,
  })
  expect(boat.deadlineIds).toHaveLength(deadlineUpdates)
})
