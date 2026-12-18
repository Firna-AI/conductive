import { expect, it } from 'vitest'

import { transcriptionsPath } from '../../shared/transcriptions'
import { FakeWorkspaceEvents } from '../../test-support/fake-events'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { createBackend, guardScope } from './backend'
import { readDevOptions } from './options'
import { routeFetch } from './router'
import { seedState } from './seed'
import { transcriptionRoutes } from './transcription-routes'

it('answers recorded audio with fixed text and fails only the first try when selected', async () => {
  const fake = (search: string) => {
    const options = readDevOptions(search)
    const backend = createBackend(
      seedState(options),
      new FakeWorkspaceEvents([]),
      () => FAKE_TIME,
      () => 'unused',
    )
    return routeFetch(
      transcriptionRoutes(backend, options),
      (path, method) => guardScope(backend.state, path, method),
      async () => {
        throw new Error('The transcription route must answer this request.')
      },
    )
  }
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'audio/webm;codecs=opus' },
    body: new Uint8Array([255, 1, 0]),
  }
  const path = transcriptionsPath(FAKE_IDS.org)
  const ready = fake('')
  const success = await ready(path, init)
  expect(success.status).toBe(200)
  expect(await success.json()).toEqual({
    text: 'Please add a search field to the workspace list.',
  })
  const fails = fake('?transcription=fail')
  const first = await fails(path, init)
  expect(first.status).toBe(502)
  expect(await first.json()).toMatchObject({
    error: { code: 'transcription_failed' },
  })
  const retry = await fails(path, {
    ...init,
    headers: { 'Content-Type': 'audio/mp4;codecs=mp4a.40.2' },
  })
  expect(retry.status).toBe(200)
  expect(await retry.json()).toEqual({
    text: 'Please add a search field to the workspace list.',
  })
  expect((await ready(transcriptionsPath('missing-org'), init)).status).toBe(
    404,
  )
  expect((await fake('?suspended=1')(path, init)).status).toBe(403)
  expect(
    (await fake('?waiting=1&firstRun=agent-login')(path, init)).status,
  ).toBe(403)
})
