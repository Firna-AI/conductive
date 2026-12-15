import { afterEach, expect, it, vi } from 'vitest'

import { FakeE2b } from '../test-support/fake-e2b'
import { SOFTWARE } from './backend-test-support'
import { setupBackendTests } from './backend-test-hooks'
import { readBuild, readBuildHistory } from './build-data'
import { startImageBuild } from './image-builds'
import {
  STORAGE_COMMAND,
  measureImageStorage,
  readImageStorage,
} from './image-storage'
import { SECONDARY_IMAGE_ACCOUNT } from './org-image-account-test-support'
import { finishImageBuild as finish } from './image-test-support'

const backendFixture = setupBackendTests()

afterEach(() => {
  vi.restoreAllMocks()
})

async function build(fixture: ReturnType<typeof backendFixture>) {
  const { images, org, user } = fixture
  const id = await startImageBuild(images, {
    orgId: org.id,
    userId: user.id,
    kind: 'build',
    software: SOFTWARE,
  })
  await finish(fixture, id)
  return id
}

it('measures before the image saves and reports the current writable space', async () => {
  const fixture = backendFixture()
  const { boat, org, runtime } = fixture
  const id = await build(fixture)
  const storage = {
    storageTotalBytes: 72_000_000_000,
    storageFreeBytes: 35_000_000_000,
  }
  const history = await readBuildHistory(runtime.env.DB, org.id)
  expect(history.builds[0]).toMatchObject({ id, ...storage })
  expect((await readBuild(runtime.env.DB, org.id, id)).build).toMatchObject(
    storage,
  )
  const measured = boat.commands.indexOf(STORAGE_COMMAND)
  const cleared = boat.commands.findIndex((command) =>
    command.startsWith('rm -rf -- '),
  )
  expect(cleared).toBeGreaterThanOrEqual(0)
  expect(measured).toBeGreaterThan(cleared)
  expect(boat.commands[measured]).toMatch(/ -- \/ \|/)
  expect(boat.starts[0]).toHaveProperty('env')
  expect(boat.starts[0]).not.toHaveProperty('env.CONDUCTIVE_DISK_LINE_BYTES')

  const diskLines = new Map([['boat', { bytes: 70_000_000_000 }]])
  const changedStorage = {
    storageTotalBytes: 70_000_000_000,
    storageFreeBytes: 33_000_000_000,
  }
  const changedHistory = await readBuildHistory(
    runtime.env.DB,
    org.id,
    diskLines,
  )
  expect.soft(changedHistory.builds[0]).toMatchObject({ id, ...changedStorage })
  expect(
    (await readBuild(runtime.env.DB, org.id, id, diskLines)).build,
  ).toMatchObject(changedStorage)
})

it('finishes a build past the workspace disk line and reports zero free storage', async () => {
  const fixture = backendFixture()
  const { boat, org, runtime } = fixture
  boat.storageOutput = '84204138496 73000000000 7721936384\n'

  const id = await build(fixture)

  expect((await readBuild(runtime.env.DB, org.id, id)).build).toMatchObject({
    state: 'succeeded',
    storageTotalBytes: 72_000_000_000,
    storageFreeBytes: 0,
  })
})

it('stores the root disk size and available bytes when the account has no disk line', async () => {
  const fixture = backendFixture()
  const { org, runtime } = fixture
  const server = new FakeE2b()
  server.envd.result.stdout = '50100000000 18500000000 31200000000\n'
  runtime.env.SANDBOX_PROVIDER_ACCOUNTS = JSON.stringify({
    e2b: {
      kind: 'e2b',
      apiKey: server.apiKey,
      domain: server.domain,
      templateId: 'e2b-template',
    },
  })
  const fetch = runtime.dependencies.fetch
  runtime.dependencies.fetch = (request) =>
    new URL(request.url).hostname.endsWith(server.domain)
      ? server.fetch(request)
      : fetch(request)
  await runtime.env.DB.prepare(
    'UPDATE orgs SET provider_account = ? WHERE id = ?',
  )
    .bind('e2b', org.id)
    .run()

  const id = await build(fixture)

  const storage = {
    state: 'succeeded',
    storageTotalBytes: 50_100_000_000,
    storageFreeBytes: 31_200_000_000,
  }
  const db = runtime.env.DB
  expect((await readBuild(db, org.id, id)).build).toMatchObject(storage)
  await db
    .prepare(
      'UPDATE image_builds SET storage_root_used_bytes = NULL WHERE id = ?',
    )
    .bind(id)
    .run()
  expect((await readBuild(db, org.id, id)).build).toMatchObject(storage)
  expect(server.envd.commands).toContainEqual(
    expect.objectContaining({ command: STORAGE_COMMAND }),
  )
  expect(server.envd.environmentContents).toHaveLength(1)
  expect(server.envd.environmentContents[0]).not.toContain(
    'CONDUCTIVE_DISK_LINE_BYTES',
  )
})

it('finishes a build without a number when the measurement fails', async () => {
  const fixture = backendFixture()
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  fixture.boat.storageOutput = 'done\n'
  const id = await build(fixture)
  const history = await readBuildHistory(fixture.runtime.env.DB, fixture.org.id)
  expect(history.currentImageBuildId).toBe(id)
  expect(history.builds[0]).toMatchObject({
    state: 'succeeded',
    storageTotalBytes: null,
    storageFreeBytes: null,
  })
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({ kind: 'image_storage_unmeasured' }),
  )
})

it('gives no number for a build of another provider account', async () => {
  const fixture = backendFixture()
  const { org, runtime } = fixture
  const id = await build(fixture)
  await runtime.env.DB.prepare(
    'UPDATE orgs SET provider_account = ? WHERE id = ?',
  )
    .bind(SECONDARY_IMAGE_ACCOUNT, org.id)
    .run()
  const history = await readBuildHistory(runtime.env.DB, org.id)
  expect(history.builds[0]).toMatchObject({
    id,
    storageTotalBytes: null,
    storageFreeBytes: null,
  })
})

it('gives no number for a build that failed after its measurement', async () => {
  const fixture = backendFixture()
  const { org, runtime } = fixture
  const id = await build(fixture)
  // The save step stores the numbers before the snapshot, which can fail.
  await runtime.env.DB.prepare(
    "UPDATE image_builds SET state = 'failed' WHERE id = ?",
  )
    .bind(id)
    .run()
  const empty = { storageTotalBytes: null, storageFreeBytes: null }
  const history = await readBuildHistory(runtime.env.DB, org.id)
  expect(history.builds[0]).toMatchObject({ id, ...empty })
  expect((await readBuild(runtime.env.DB, org.id, id)).build).toMatchObject(
    empty,
  )
})

it.each([
  ['', null],
  ['done\n', null],
  ['0 0 0\n', null],
  ['100 120 0\n', null],
  ['100 70 40\n', null],
  ['1e3 10 20\n', null],
  [' 100  50  40\n', { totalBytes: 100, usedBytes: 50, freeBytes: 40 }],
])('reads the df line %j', (stdout, storage) => {
  expect(readImageStorage(stdout)).toEqual(storage)
})

it('measures the disk that holds the home folder, which is /data on Instabox', async () => {
  // The figures of each disk, as df prints them on a live Instabox machine.
  const disks: Record<string, string> = {
    '/': '83955703808 7447523328 72507670528\n',
    '/data': '57940492288 18874368 57921617920\n',
  }
  const provider = {
    runCommand: async (_id: string, command: string) => {
      const disk = / -- (\S+) \|/.exec(command)?.[1] ?? ''
      return {
        exitCode: disk in disks ? 0 : 1,
        stdout: disks[disk] ?? '',
        stderr: '',
        timedOut: false,
      }
    },
  }
  expect(
    await measureImageStorage(provider, 'sandbox-one', 'instabox'),
  ).toEqual({
    totalBytes: 57_940_492_288,
    usedBytes: 18_874_368,
    freeBytes: 57_921_617_920,
  })
  expect(await measureImageStorage(provider, 'sandbox-one', 'e2b')).toEqual({
    totalBytes: 83_955_703_808,
    usedBytes: 7_447_523_328,
    freeBytes: 72_507_670_528,
  })
})
