import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import {
  imageForm,
  imageRouteFixture,
  PNG,
  PROMPT,
} from './image-route.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('rejects invalid image metadata and file parts before calling OpenAI', async () => {
  const fixture = await imageRouteFixture(harness)
  const duplicate = imageForm()
  duplicate.append('request', JSON.stringify({ prompt: PROMPT }))
  const malformed = imageForm()
  malformed.set('request', '{')
  const referenceText = imageForm()
  referenceText.append('reference', 'a path on the caller')
  const png = new Blob([Buffer.from(PNG, 'base64')], { type: 'image/png' })
  const gif = new Blob(['GIF89a'])
  const impostor = new Blob(['not an image'], { type: 'image/png' })
  for (const [scenario, body] of [
    ['wrong media type', JSON.stringify({ prompt: PROMPT })],
    ['missing metadata', new FormData()],
    ['repeated metadata', duplicate],
    ['malformed metadata', malformed],
    ['JSON scalar', imageForm('a prompt')],
    ['empty prompt', imageForm({ prompt: '' })],
    ['long prompt', imageForm({ prompt: '🙂'.repeat(32_001) })],
    [
      'size outside pixel form',
      imageForm({ prompt: PROMPT, size: '1024 by 768' }),
    ],
    ['zero width', imageForm({ prompt: PROMPT, size: '0x768' })],
    ['null quality', imageForm({ prompt: PROMPT, quality: null })],
    ['unknown quality', imageForm({ prompt: PROMPT, quality: 'best' })],
    ['unknown model', imageForm({ prompt: PROMPT, model: 'gpt-image-2' })],
    ['null model', imageForm({ prompt: PROMPT, model: null })],
    ['null resend', imageForm({ prompt: PROMPT, resend: null })],
    ['reference as text', referenceText],
    ['GIF reference', imageForm({ prompt: PROMPT }, [gif])],
    ['false media type', imageForm({ prompt: PROMPT }, [impostor])],
    [
      'more than four files',
      imageForm({ prompt: PROMPT }, [png, png, png, png, png]),
    ],
  ] as const) {
    const reply = await fixture.request(body)
    expect(reply.status, scenario).toBe(400)
    expect(await reply.json(), scenario).toMatchObject({
      error: { code: 'invalid_input' },
    })
  }
})

it('rejects one byte above the total reference limit inside the upload budget', async () => {
  const fixture = await imageRouteFixture(harness)
  const reference = new Uint8Array(20 * 1024 * 1024 + 1)
  reference.set(Buffer.from(PNG, 'base64'))
  const reply = await fixture.request(
    imageForm({ prompt: PROMPT }, [new Blob([reference])]),
  )
  expect(reply.status).toBe(400)
  expect(await reply.json()).toMatchObject({ error: { code: 'invalid_input' } })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
})

it('counts Unicode characters and accepts the full prompt length', async () => {
  const fixture = await imageRouteFixture(harness)
  const prompt = '🙂'.repeat(32_000)
  const reply = await fixture.request(imageForm({ prompt }))
  expect(reply.status).toBe(200)
  await reply.text()
  const [[sent]] = fixture.direct.mock.calls
  expect(await sent.json()).toMatchObject({ prompt })
})
