import { vi } from 'vitest'

import { transcriptionsPath } from '../../src/shared/transcriptions'
import { createApp } from '../application'
import type { TranscriptionModelCall } from '../chat/transcription-model'
import type { AppEnv } from '../env'
import { memberFixture } from '../members/members-test-support'
import {
  TEST_ORIGIN,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'

export async function transcriptionFixture(harness: TestHarness) {
  const fixture = await memberFixture(harness)
  let now = TEST_TIME
  let sequence = 0
  const run = vi
    .fn<TranscriptionModelCall>()
    .mockResolvedValue({ text: 'Please fix the chat input.' })
  harness.env.CONDUCTIVE_TRANSCRIPTION_MODEL = 'operator-speech-model'
  const app = createApp({
    now: () => now,
    randomToken: () => `transcription-${++sequence}`,
    transcriptionModel: run,
  })
  const path = transcriptionsPath(fixture.org.id)
  const fetch = (request: Request, env: AppEnv = harness.env) =>
    app.fetch(request, env)
  const send = (
    init: RequestInit = {},
    session = fixture.member.session,
    route = path,
  ) => {
    const headers = new Headers(init.headers)
    headers.set('Cookie', session)
    if (!headers.has('Origin')) headers.set('Origin', TEST_ORIGIN)
    if (!headers.has('Content-Type'))
      headers.set('Content-Type', 'audio/webm;codecs=opus')
    return fetch(
      new Request(`${TEST_ORIGIN}${route}`, {
        method: 'POST',
        body: Uint8Array.from([0, 1, 255]),
        ...init,
        headers,
      }),
    )
  }
  const leases = async () =>
    (
      await harness.env.DB.prepare(
        'SELECT user_id AS userId, token, expires_at AS expiresAt FROM transcription_leases ORDER BY user_id',
      ).all<{ userId: string; token: string; expiresAt: number }>()
    ).results
  return {
    ...fixture,
    run,
    path,
    fetch,
    send,
    leases,
    setTime(value: number) {
      now = value
    },
  }
}

export type TranscriptionFixture = Awaited<
  ReturnType<typeof transcriptionFixture>
>
