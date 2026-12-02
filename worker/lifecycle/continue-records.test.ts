import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'

import { WORKSPACE_ID } from '../chat/harness.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import { heldOperation } from '../test-support/held-operation'
import { continueRecordsFixture } from './continue-records.test-support'
import { CONTINUE_JOB_KEY, continueJobKey } from './continue-types'
import { rememberWorkerVersion } from './job-steps'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
  rememberWorkerVersion({ CF_VERSION_METADATA: { id: 'records-test-version' } })
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})
afterEach(() => vi.restoreAllMocks())

it('records all six phases in one batch after a stopped workspace continues', async () => {
  const { f, batches, start, rows, expected, setTime } =
    await continueRecordsFixture(harness)
  await f.env.DB.prepare("UPDATE workspaces SET state = 'stopped' WHERE id = ?")
    .bind(WORKSPACE_ID)
    .run()
  const id = await start()
  for (const [phase, at] of [
    ['resume', 10],
    ['check', 20],
    ['fetch', 30],
    ['move', 40],
    ['publish', 50],
  ] as const) {
    setTime(at)
    await f.advanceTo(phase)
  }
  expect(batches).toEqual([])
  expect(await rows(id)).toEqual([])

  setTime(60)
  await f.failNextCommit('after', 'The committed Continue reply was lost.')
  await f.coordinator.advance()
  await expect(f.result(id)).resolves.toMatchObject({ state: 'continued' })

  f.reconstruct()
  setTime(70)
  await f.finish()
  expect(batches.map(({ size }) => size)).toEqual([6])
  await batches[0].written
  expect(await rows(id)).toEqual(
    expected(id, [
      ['verify', 0, 10, 'done'],
      ['resume', 10, 20, 'done'],
      ['check', 20, 30, 'done'],
      ['fetch', 30, 40, 'done'],
      ['move', 40, 50, 'done'],
      ['publish', 50, 60, 'done'],
    ]),
  )
})

it('records the local-work question as a completed check', async () => {
  const { f, batches, start, rows, expected, setTime } =
    await continueRecordsFixture(harness)
  f.boat.synchronousOutput = ' M changed.txt\0\0' + '0\n'
  const id = await start()
  setTime(10)
  await f.advanceTo('check')
  setTime(20)
  await f.finish()
  await expect(f.result(id)).resolves.toMatchObject({
    state: 'confirmation-required',
  })
  expect(batches.map(({ size }) => size)).toEqual([2])
  await batches[0].written
  expect(await rows(id)).toEqual(
    expected(id, [
      ['verify', 0, 10, 'done'],
      ['check', 10, 20, 'done'],
    ]),
  )
})

it.each(['fails', 'is cancelled'] as const)(
  'records a failed open step when Continue %s',
  async (end) => {
    const { f, batches, start, rows, expected, setTime } =
      await continueRecordsFixture(harness)
    const id = await start()
    setTime(10)
    await f.advanceTo('check')
    setTime(20)
    await f.advanceTo('fetch')
    if (end === 'is cancelled') await f.coordinator.cancel()
    else f.boat.commandExitCode = 1
    setTime(30)
    await f.finish()
    await expect(f.result(id)).rejects.toMatchObject({
      code: 'workspace_continue_failed',
    })
    expect(batches.map(({ size }) => size)).toEqual([3])
    await batches[0].written
    expect(await rows(id)).toEqual(
      expected(id, [
        ['verify', 0, 10, 'done'],
        ['check', 10, 20, 'done'],
        ['fetch', 20, 30, 'failed'],
      ]),
    )
  },
)

it('continues an older stored job without writing step records', async () => {
  const { f, batches, start, rows } = await continueRecordsFixture(harness)
  const id = await start()
  const job = await f.advanceTo('check')
  delete job.stepTiming
  await f.storage.put(CONTINUE_JOB_KEY, job)
  await f.storage.put(continueJobKey(id), job)
  f.reconstruct()
  await f.finish()
  await expect(f.result(id)).resolves.toMatchObject({ state: 'continued' })
  expect(batches).toEqual([])
  expect(await rows(id)).toEqual([])
})

it('keeps the completed outcome while a step batch is pending and when it fails', async () => {
  const held = heldOperation()
  const { f, batches, start, rows } = await continueRecordsFixture(
    harness,
    async () => {
      await held.wait()
      throw new Error('A private D1 failure about octocat/test.')
    },
  )
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const id = await start()
  try {
    await f.finish()
    await expect(f.result(id)).resolves.toMatchObject({ state: 'continued' })
    expect(await f.active()).toBeNull()
    expect(batches.map(({ size }) => size)).toEqual([5])
    expect(warn).not.toHaveBeenCalled()
  } finally {
    held.release()
  }

  await expect(batches[0].written).rejects.toThrow('A private D1 failure')
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({ kind: 'unexpected_error' }),
  )
  expect(JSON.stringify(warn.mock.calls)).not.toContain('octocat/test')
  await f.coordinator.advance()
  expect(batches.map(({ size }) => size)).toEqual([5])
  expect(await rows(id)).toEqual([])
  await expect(f.result(id)).resolves.toMatchObject({ state: 'continued' })
})
