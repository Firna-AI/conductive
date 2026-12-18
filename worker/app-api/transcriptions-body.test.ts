import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { transcriptionsPath } from '../../src/shared/transcriptions'
import { requestBodyEntry } from '../http/request-body'
import {
  streamedBody,
  streamedRequest,
} from '../http/request-body.test-support'
import { SESSION_COOKIE } from '../security/cookies'
import {
  DESKTOP_ORIGIN,
  DESKTOP_SESSION_COOKIE,
} from '../security/desktop-contract'
import {
  createHarness,
  TEST_ORIGIN,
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

it('counts audio bytes at the five MB boundary and gives desktop CORS on success and body errors', async () => {
  const client = await transcriptionFixture(harness)
  for (const declared of [false, true]) {
    for (const size of [5_000_000, 5_000_001]) {
      const headers = new Headers({
        Cookie: client.member.session.replace(
          SESSION_COOKIE,
          DESKTOP_SESSION_COOKIE,
        ),
        Origin: DESKTOP_ORIGIN,
        'Content-Type': ' Audio/MP4;codecs=mp4a.40.2 ',
      })
      if (declared) headers.set('Content-Length', '1')
      const stream = streamedBody([
        new Uint8Array(5_000_000),
        new Uint8Array(size - 5_000_000),
      ])
      const response = await client.fetch(
        streamedRequest(`${TEST_ORIGIN}${client.path}`, stream.body, headers),
      )
      expect(response.status).toBe(size === 5_000_000 ? 200 : 413)
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
        DESKTOP_ORIGIN,
      )
      expect(response.headers.get('Cache-Control')).toBe('no-store')
      expect(await client.leases()).toEqual([])
      expect(await response.json()).toMatchObject(
        size === 5_000_000
          ? { text: 'Please fix the chat input.' }
          : { error: { code: 'recording_too_large' } },
      )
      expect(stream.observed.cancelled).toBe(size === 5_000_000 ? 0 : 1)
    }
  }
  expect(client.run).toHaveBeenCalledTimes(2)
  const wrongType = await client.send(
    { headers: { Origin: DESKTOP_ORIGIN, 'Content-Type': 'text/plain' } },
    client.member.session.replace(SESSION_COOKIE, DESKTOP_SESSION_COOKIE),
  )
  expect(wrongType.status).toBe(415)
  expect(wrongType.headers.get('Access-Control-Allow-Origin')).toBe(
    DESKTOP_ORIGIN,
  )
})

it('leaves other methods and hosts at the default body limit', async () => {
  const handle = requestBodyEntry(async (request) => {
    await request.arrayBuffer()
    return new Response(null, { status: 204 })
  })
  const path = transcriptionsPath('org')
  for (const [origin, method] of [
    [TEST_ORIGIN, 'PUT'],
    ['https://machines.conductive.test', 'POST'],
  ] as const) {
    const stream = streamedBody([new Uint8Array(1_000_001)])
    const response = await handle(
      streamedRequest(
        `${origin}${path}`,
        stream.body,
        { 'Content-Type': 'audio/webm' },
        method,
      ),
      harness.env,
    )
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({
      error: { code: 'body_too_large' },
    })
  }
})
