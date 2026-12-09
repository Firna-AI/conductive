import { expect, it } from 'vitest'

import { TEST_TIME } from '../test-support/harness'
import { setupBackendTests } from './backend-test-hooks'
import { readBuild, readBuildHistory } from './build-data'
import { buildEventsResponse } from './build-stream'
import {
  publishVisibilityBuild,
  seedVisibilityBuild,
} from './provider-switch-visibility.test-support'

const fixtureForTest = setupBackendTests()

it('shows running, failed, and successful switch builds in member history, marked as builds that take no saved changes', async () => {
  const fixture = fixtureForTest()
  for (const [index, state] of (
    ['running', 'failed', 'succeeded'] as const
  ).entries()) {
    await seedVisibilityBuild(fixture, {
      id: `switch-${state}`,
      state,
      now: TEST_TIME + index,
      switchBuild: true,
    })
  }
  const history = await readBuildHistory(fixture.images.env.DB, fixture.org.id)
  expect(
    history.builds.map(({ id, state, takesSavedChanges }) => ({
      id,
      state,
      takesSavedChanges,
    })),
  ).toEqual([
    { id: 'switch-succeeded', state: 'succeeded', takesSavedChanges: false },
    { id: 'switch-failed', state: 'failed', takesSavedChanges: false },
    { id: 'switch-running', state: 'running', takesSavedChanges: false },
    { id: 'published-image', state: 'succeeded', takesSavedChanges: undefined },
  ])
  expect(history.currentImageBuildId).toBe('published-image')
})

it('names the published switch build as the current build', async () => {
  const fixture = fixtureForTest()
  const db = fixture.images.env.DB
  await seedVisibilityBuild(fixture, {
    id: 'published-switch',
    state: 'succeeded',
    now: TEST_TIME,
    switchBuild: true,
  })
  expect((await readBuildHistory(db, fixture.org.id)).currentImageBuildId).toBe(
    'published-image',
  )
  await publishVisibilityBuild(fixture, 'published-switch')
  await seedVisibilityBuild(fixture, {
    id: 'newest-failure',
    state: 'failed',
    now: TEST_TIME + 1,
  })
  expect((await readBuildHistory(db, fixture.org.id)).currentImageBuildId).toBe(
    'published-switch',
  )
})

it('gives members the log of a switch build and rejects builds of other orgs', async () => {
  const fixture = fixtureForTest()
  const { images, org, user, runtime } = fixture
  await seedVisibilityBuild(fixture, {
    id: 'switch-build',
    state: 'failed',
    now: TEST_TIME,
    switchBuild: true,
  })
  await images.env.DB.prepare(
    `INSERT INTO orgs (id, name, creator_user_id, created_at)
     VALUES ('other-org', 'Other org', ?, ?)`,
  )
    .bind(user.id, TEST_TIME)
    .run()
  await seedVisibilityBuild(fixture, {
    id: 'other-org-build',
    orgId: 'other-org',
    state: 'failed',
    now: TEST_TIME,
  })
  const read = await readBuild(images.env.DB, org.id, 'switch-build')
  expect(read.build).toMatchObject({ id: 'switch-build', state: 'failed' })
  expect(read.log.map((event) => event.text)).toEqual(['build output'])
  const stream = await buildEventsResponse({
    env: runtime.env,
    orgId: org.id,
    userId: user.id,
    buildId: 'switch-build',
    after: 0,
  })
  expect(stream.status).toBe(200)
  await stream.body?.cancel()
  await expect
    .soft(readBuild(images.env.DB, org.id, 'other-org-build'))
    .rejects.toMatchObject({ status: 404, code: 'build_not_found' })
  const otherStream = buildEventsResponse({
    env: runtime.env,
    orgId: org.id,
    userId: user.id,
    buildId: 'other-org-build',
    after: 0,
  }).then(async (response) => {
    await response.body?.cancel()
    return response
  })
  await expect.soft(otherStream).rejects.toMatchObject({
    status: 404,
    code: 'build_not_found',
  })
})

it('keeps pending script and repository notices when a switch publishes after a refresh', async () => {
  const fixture = fixtureForTest()
  const { images, org, repositoryId } = fixture
  const db = images.env.DB
  await db.batch([
    db
      .prepare('UPDATE settings SET install_script = ? WHERE org_id = ?')
      .bind('echo saved for a later build', org.id),
    db
      .prepare('UPDATE repositories SET selected = 0 WHERE id = ?')
      .bind(repositoryId),
    db
      .prepare(
        `INSERT INTO repositories
         (id, org_id, github_repository_id, full_name, default_branch, selected)
         VALUES ('waiting-repository', ?, 2, 'example/waiting', 'main', 1)`,
      )
      .bind(org.id),
  ])
  await seedVisibilityBuild(fixture, {
    id: 'published-refresh',
    kind: 'refresh',
    state: 'succeeded',
    installScript: 'echo saved for a later build',
    now: TEST_TIME,
  })
  await publishVisibilityBuild(fixture, 'published-refresh')
  const expected = {
    installScript: true,
    addedRepositories: [
      { id: 'waiting-repository', fullName: 'example/waiting' },
    ],
    removedRepositories: [{ id: repositoryId, fullName: 'example/repository' }],
  }
  expect((await readBuildHistory(db, org.id)).changes).toEqual(expected)
  await seedVisibilityBuild(fixture, {
    id: 'published-switch',
    state: 'succeeded',
    sourceBuildId: 'published-refresh',
    installScript: '',
    now: TEST_TIME + 1,
    switchBuild: true,
  })
  await publishVisibilityBuild(fixture, 'published-switch')
  expect((await readBuildHistory(db, org.id)).changes).toEqual(expected)
  await db.batch([
    db
      .prepare("UPDATE settings SET install_script = '' WHERE org_id = ?")
      .bind(org.id),
    db
      .prepare('UPDATE repositories SET selected = 1 WHERE id = ?')
      .bind(repositoryId),
    db.prepare(
      "UPDATE repositories SET selected = 0 WHERE id = 'waiting-repository'",
    ),
  ])
  expect((await readBuildHistory(db, org.id)).changes).toEqual({
    installScript: false,
    addedRepositories: [],
    removedRepositories: [],
  })
})
