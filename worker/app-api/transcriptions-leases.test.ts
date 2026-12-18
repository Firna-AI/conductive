import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { transcriptionsPath } from '../../src/shared/transcriptions'
import { streamedRequest } from '../http/request-body.test-support'
import { heldOperation } from '../test-support/held-operation'
import {
  createHarness,
  TEST_ORIGIN,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { transcriptionFixture } from './transcriptions.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => harness.dispose())

it('claims before reading audio and refuses a concurrent request in any org without a model call', async () => {
  const client = await transcriptionFixture(harness)
  const db = harness.env.DB
  await db.batch([
    db
      .prepare(
        'INSERT INTO orgs (id, name, creator_user_id, created_at) VALUES (?, ?, ?, ?)',
      )
      .bind('second-org', 'Second org', client.member.user.id, TEST_TIME),
    db
      .prepare(
        "INSERT INTO org_members (org_id, user_id, role, joined_at) VALUES (?, ?, 'admin', ?)",
      )
      .bind('second-org', client.member.user.id, TEST_TIME),
  ])
  const reading = heldOperation()
  const body = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        await reading.wait()
        controller.enqueue(new Uint8Array([1]))
        controller.close()
      },
    },
    { highWaterMark: 0 },
  )
  const first = client.fetch(
    streamedRequest(`${TEST_ORIGIN}${client.path}`, body, {
      Cookie: client.member.session,
      Origin: TEST_ORIGIN,
      'Content-Type': 'audio/webm',
    }),
  )
  try {
    await reading.entered
    expect(await client.leases()).toEqual([
      {
        userId: client.member.user.id,
        token: 'transcription-1',
        expiresAt: TEST_TIME + 90_000,
      },
    ])
    const second = await client.send(
      {},
      client.member.session,
      transcriptionsPath('second-org'),
    )
    expect(second.status).toBe(429)
    expect(await second.json()).toMatchObject({
      error: { code: 'transcription_in_progress' },
    })
    expect(client.run).not.toHaveBeenCalled()
    expect((await client.send({}, client.other.session)).status).toBe(200)
    expect(client.run).toHaveBeenCalledTimes(1)
  } finally {
    reading.release()
    await first
  }
  expect((await first).status).toBe(200)
  expect(await client.leases()).toEqual([])
})

it('replaces a lease at ninety seconds and prevents its old owner from releasing the replacement', async () => {
  const client = await transcriptionFixture(harness)
  const firstModel = heldOperation()
  const secondModel = heldOperation()
  client.run
    .mockImplementationOnce(async () => {
      await firstModel.wait()
      return { text: 'First message.' }
    })
    .mockImplementationOnce(async () => {
      await secondModel.wait()
      return { text: 'Second message.' }
    })
  const first = client.send()
  let second: Promise<Response> | undefined
  try {
    await firstModel.entered
    client.setTime(TEST_TIME + 89_999)
    expect((await client.send()).status).toBe(429)
    client.setTime(TEST_TIME + 90_000)
    second = client.send()
    await secondModel.entered
    firstModel.release()
    expect((await first).status).toBe(200)
    expect(await client.leases()).toEqual([
      {
        userId: client.member.user.id,
        token: 'transcription-3',
        expiresAt: TEST_TIME + 180_000,
      },
    ])
  } finally {
    firstModel.release()
    secondModel.release()
    await Promise.all([first, second])
  }
  expect((await second).status).toBe(200)
  expect(await client.leases()).toEqual([])
})

it('releases after a failed body read so the next recording can run', async () => {
  const client = await transcriptionFixture(harness)
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        controller.error(new Error('audio source lost'))
      },
    },
    { highWaterMark: 0 },
  )
  const response = await client.fetch(
    streamedRequest(`${TEST_ORIGIN}${client.path}`, body, {
      Cookie: client.member.session,
      Origin: TEST_ORIGIN,
      'Content-Type': 'audio/webm',
    }),
  )
  expect(response.status).toBe(500)
  expect(await client.leases()).toEqual([])
  expect(client.run).not.toHaveBeenCalled()
  expect((await client.send()).status).toBe(200)
})
