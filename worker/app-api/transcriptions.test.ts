import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'

import { transcriptionsPath } from '../../src/shared/transcriptions'
import { createApp } from '../application'
import {
  streamedBody,
  streamedRequest,
} from '../http/request-body.test-support'
import {
  TEST_ORIGIN,
  TEST_TIME,
  createHarness,
  type TestHarness,
} from '../test-support/harness'
import { transcriptionFixture } from './transcriptions.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
  delete harness.env.CONDUCTIVE_TRANSCRIPTION_MODEL
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})
afterAll(async () => harness.dispose())

it('returns only the text of a recording for an org member without logging it', async () => {
  const client = await transcriptionFixture(harness)
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const response = await client.send()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ text: 'Please fix the chat input.' })
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(client.run).toHaveBeenCalledExactlyOnceWith(
    'operator-speech-model',
    { audio: 'AAH/', task: 'transcribe' },
    { signal: expect.any(AbortSignal) },
  )
  expect(await client.leases()).toEqual([])
  expect(warning).not.toHaveBeenCalled()
})

it('refuses access before pulling a recording or claiming a lease', async () => {
  const client = await transcriptionFixture(harness)
  await harness.env.DB.prepare(
    'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
  )
    .bind(client.org.id, client.other.user.id)
    .run()
  const cases = [
    {
      cookie: '',
      origin: TEST_ORIGIN,
      path: client.path,
      status: 401,
      code: 'sign_in_required',
    },
    {
      cookie: client.member.session,
      origin: 'https://other.test',
      path: client.path,
      status: 403,
      code: 'origin_forbidden',
    },
    {
      cookie: client.other.session,
      origin: TEST_ORIGIN,
      path: client.path,
      status: 404,
      code: 'org_not_found',
    },
    {
      cookie: client.member.session,
      origin: TEST_ORIGIN,
      path: transcriptionsPath('another-org'),
      status: 404,
      code: 'org_not_found',
    },
  ]
  for (const value of cases) {
    const stream = streamedBody([new Uint8Array(5_000_001)])
    const response = await client.fetch(
      streamedRequest(`${TEST_ORIGIN}${value.path}`, stream.body, {
        Cookie: value.cookie,
        Origin: value.origin,
        'Content-Type': 'audio/webm',
      }),
    )
    expect(response.status).toBe(value.status)
    expect(await response.json()).toMatchObject({ error: { code: value.code } })
    expect(stream.observed.pulled).toBe(0)
  }
  await harness.env.DB.prepare('UPDATE orgs SET suspended_at = ? WHERE id = ?')
    .bind(TEST_TIME, client.org.id)
    .run()
  const stream = streamedBody([new Uint8Array(5_000_001)])
  const suspended = await client.fetch(
    streamedRequest(`${TEST_ORIGIN}${client.path}`, stream.body, {
      Cookie: client.member.session,
      Origin: TEST_ORIGIN,
      'Content-Type': 'audio/webm',
    }),
  )
  expect(suspended.status).toBe(403)
  expect(await suspended.json()).toMatchObject({
    error: { code: 'org_suspended' },
  })
  expect(stream.observed.pulled).toBe(0)
  expect(await client.leases()).toEqual([])
  expect(client.run).not.toHaveBeenCalled()
})

it('refuses missing or unsupported audio types without reading the body', async () => {
  const client = await transcriptionFixture(harness)
  for (const type of [
    null,
    'text/plain',
    'application/octet-stream',
    'audio/wav',
  ]) {
    const headers = new Headers({
      Cookie: client.member.session,
      Origin: TEST_ORIGIN,
    })
    if (type !== null) headers.set('Content-Type', type)
    const stream = streamedBody([new Uint8Array(1)])
    const response = await client.fetch(
      streamedRequest(`${TEST_ORIGIN}${client.path}`, stream.body, headers),
    )
    expect(response.status).toBe(415)
    expect(await response.json()).toMatchObject({
      error: { code: 'recording_type_unsupported' },
    })
    expect(stream.observed.pulled).toBe(0)
  }
  expect(client.run).not.toHaveBeenCalled()
  expect(await client.leases()).toEqual([])
})

it('returns unavailable without reading audio when the model or binding is missing', async () => {
  const client = await transcriptionFixture(harness)
  for (const model of [undefined, ' ', 'operator-speech-model']) {
    const app = createApp({
      now: () => TEST_TIME,
      ...(model === 'operator-speech-model'
        ? {}
        : { transcriptionModel: client.run }),
    })
    const stream = streamedBody([new Uint8Array(1)])
    const response = await app.fetch(
      streamedRequest(`${TEST_ORIGIN}${client.path}`, stream.body, {
        Cookie: client.member.session,
        Origin: TEST_ORIGIN,
        'Content-Type': 'audio/mp4',
      }),
      { ...harness.env, CONDUCTIVE_TRANSCRIPTION_MODEL: model },
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({
      error: { code: 'transcription_unavailable' },
    })
    expect(stream.observed.pulled).toBe(0)
  }
  expect(client.run).not.toHaveBeenCalled()
  expect(await client.leases()).toEqual([])
})

it('releases the lease after a failed model and returns a safe failure', async () => {
  const client = await transcriptionFixture(harness)
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  client.run.mockRejectedValueOnce(new Error('private audio and transcription'))
  const response = await client.send()
  expect(response.status).toBe(502)
  expect(await response.json()).toEqual({
    error: {
      code: 'transcription_failed',
      message: 'The recording was not turned into text. Try again.',
    },
  })
  expect(warning).toHaveBeenCalledExactlyOnceWith({
    kind: 'transcription_request_failed',
    message: 'The transcription request failed.',
    error: { kind: 'error' },
  })
  expect(await client.leases()).toEqual([])
  expect((await client.send()).status).toBe(200)
  expect(client.run).toHaveBeenCalledTimes(2)
})
