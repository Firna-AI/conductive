import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { continueFixture } from './continue.test-support'
import { CONTINUE_JOB_KEY, continueJobKey } from './continue-types'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

async function continueWrites(
  f: Awaited<ReturnType<typeof continueFixture>>,
  continueId: string,
) {
  const { writes } = await f.snapshot()
  const replyKey = continueJobKey(continueId)
  return writes.filter((key) => key === CONTINUE_JOB_KEY || key === replyKey)
}

it('writes the active job once and leaves the pending reply when the phase changes', async () => {
  const f = await continueFixture(harness)
  const pending = await f.start()
  if (pending.state !== 'pending') throw new Error('Expected pending Continue.')
  const before = (await continueWrites(f, pending.continueId)).length

  await f.advanceTo('check')

  expect((await continueWrites(f, pending.continueId)).slice(before)).toEqual([
    CONTINUE_JOB_KEY,
  ])
  expect(await f.result(pending.continueId)).toEqual(pending)
})

it('skips both writes when a running fetch poll leaves the offsets unchanged', async () => {
  const f = await continueFixture(harness)
  f.boat.commandRunning = true
  const pending = await f.start()
  if (pending.state !== 'pending') throw new Error('Expected pending Continue.')
  await f.coordinator.advance()
  expect(await f.active()).toMatchObject({
    phase: 'fetch',
    processId: 1,
    stdoutOffset: 0,
    stderrOffset: 0,
  })
  const before = (await continueWrites(f, pending.continueId)).length

  await f.clock.advance(250)
  await f.coordinator.advance()

  expect(f.boat.statusRequests).toHaveLength(2)
  expect((await continueWrites(f, pending.continueId)).slice(before)).toEqual(
    [],
  )
})

it('reaches publish in six advances of one alarm and schedules publication at once', async () => {
  const f = await continueFixture(harness)
  const pending = await f.start()
  if (pending.state !== 'pending') throw new Error('Expected pending Continue.')
  await f.coordinator.advance()

  expect(await f.active()).toMatchObject({ phase: 'publish' })
  expect(f.boat.commandRequests.map(({ detached }) => detached)).toEqual([
    false,
    true,
    true,
  ])
  expect(f.boat.statusRequests.map(({ processId }) => processId)).toEqual([
    1, 2,
  ])
  expect(f.scheduled).toEqual([TEST_TIME, TEST_TIME])
  expect(await f.result(pending.continueId)).toEqual(pending)

  await f.coordinator.advance()
  expect(f.scheduled).toEqual([TEST_TIME, TEST_TIME, null])
  await expect(f.result(pending.continueId)).resolves.toMatchObject({
    state: 'continued',
  })
})

it('schedules the next advance at once when the run reaches five seconds', async () => {
  const f = await continueFixture(harness)
  const refresh = f.options.refresh
  f.options.refresh = async (...args) => {
    const snapshot = await refresh(...args)
    await f.clock.advance(5_000)
    return snapshot
  }

  await f.start()
  await f.coordinator.advance()
  expect(await f.active()).toMatchObject({ phase: 'check' })
  expect(f.boat.commands).toEqual([])
  expect(f.scheduled).toEqual([TEST_TIME, TEST_TIME + 5_000])
})

it('polls a running fetch at 250 milliseconds and at one second from age five seconds', async () => {
  const f = await continueFixture(harness)
  f.boat.commandRunning = true
  const pending = await f.start()
  if (pending.state !== 'pending') throw new Error('Expected pending Continue.')
  await f.coordinator.advance()
  expect(await f.active()).toMatchObject({ phase: 'fetch', processId: 1 })
  expect(f.boat.statusRequests).toHaveLength(1)
  expect(f.scheduled).toEqual([TEST_TIME, TEST_TIME + 250])

  await f.clock.advance(250)
  await f.coordinator.advance()
  expect(f.boat.statusRequests).toHaveLength(2)
  expect(f.scheduled.at(-1)).toBe(TEST_TIME + 500)

  f.reconstruct()
  await f.clock.advance(4_500)
  await f.coordinator.advance()
  expect(f.scheduled.at(-1)).toBe(TEST_TIME + 5_000)

  await f.clock.advance(250)
  await f.coordinator.advance()
  expect(f.boat.statusRequests).toHaveLength(4)
  expect(f.scheduled.at(-1)).toBe(TEST_TIME + 6_000)

  f.boat.commandRunning = false
  const beforeCommand = f.boat.beforeCommand
  f.boat.beforeCommand = async (command, detached) => {
    await beforeCommand?.(command, detached)
    if (detached) f.boat.commandRunning = true
  }
  await f.clock.advance(1_000)
  await f.coordinator.advance()
  expect(await f.active()).toMatchObject({
    phase: 'move',
    processId: 2,
    commandStartedAt: TEST_TIME + 6_000,
    stepTiming: {
      starts: [
        { step: 'verify', startedAt: TEST_TIME },
        { step: 'check', startedAt: TEST_TIME },
        { step: 'fetch', startedAt: TEST_TIME },
        { step: 'move', startedAt: TEST_TIME + 6_000 },
      ],
    },
  })
  expect(f.scheduled.at(-1)).toBe(TEST_TIME + 6_250)

  f.boat.commandRunning = false
  await f.clock.advance(250)
  await f.coordinator.advance()
  await expect(f.result(pending.continueId)).resolves.toMatchObject({
    state: 'continued',
  })
  expect(f.scheduled.at(-1)).toBeNull()
})

it('polls a running command from an older job after one second', async () => {
  const f = await continueFixture(harness)
  f.boat.commandRunning = true
  await f.start()
  await f.coordinator.advance()
  const job = await f.active()
  if (!job) throw new Error('Expected a running Continue job.')
  delete job.commandStartedAt
  await f.storage.put(CONTINUE_JOB_KEY, job)
  f.reconstruct()

  await f.clock.advance(250)
  await f.coordinator.advance()
  expect(f.boat.statusRequests).toHaveLength(2)
  expect(f.scheduled.at(-1)).toBe(TEST_TIME + 1_250)
})
