import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import {
  codexAccount,
  codexTestTokens,
} from '../model-gateway/codex-login.test-support'
import { codexTokenPaths } from '../model-gateway/paths'
import { EGRESS_ORIGIN_HEADER } from '../model-gateway/egress'
import { deferred } from '../model-gateway/http.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  ACCESS_TOKEN,
  chatGptAccounts,
  imageForm,
  imageReply,
  imageRouteFixture,
  PNG,
  PROMPT,
  REGIONAL_ORIGIN,
} from './image-route.test-support'

const GENERATIONS = '/backend-api/codex/images/generations'
const EDITS = '/backend-api/codex/images/edits'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('uses ChatGPT account discovery and routes generation through egress', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  fixture.egress.mockResolvedValueOnce(chatGptAccounts())
  fixture.egress.mockResolvedValueOnce(
    imageReply(`${ACCESS_TOKEN} ${REGIONAL_ORIGIN}${GENERATIONS}`),
  )
  const reply = await fixture.request()
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({
    imageBase64: PNG,
    revisedPrompt: '[redacted] [redacted]',
  })
  expect(fixture.direct).not.toHaveBeenCalled()
  expect(fixture.egress).toHaveBeenCalledTimes(2)
  const [[metadata], [sent]] = fixture.egress.mock.calls
  expect(new URL(metadata.url).pathname).toBe(codexTokenPaths.accounts)
  expect(metadata.method).toBe('GET')
  expect(metadata.headers.get(EGRESS_ORIGIN_HEADER)).toBe('https://chatgpt.com')
  expect(new URL(sent.url).pathname).toBe(GENERATIONS)
  expect(sent.headers.get(EGRESS_ORIGIN_HEADER)).toBe(REGIONAL_ORIGIN)
  expect(sent.headers.get('authorization')).toBe(`Bearer ${ACCESS_TOKEN}`)
  expect(sent.headers.get('chatgpt-account-id')).toBe(codexAccount.accountId)
  expect(sent.headers.get('x-openai-account-routing-override')).toBe('us')
  expect(await sent.json()).toEqual({
    model: 'gpt-image-2',
    background: 'opaque',
    prompt: PROMPT,
    size: 'auto',
    quality: 'auto',
  })
})

it('renews a ChatGPT 401 once and sends raw references on the edit path', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const rotated = codexTestTokens('rotated-access-token')
  fixture.direct.mockResolvedValueOnce(
    Response.json({
      access_token: rotated.accessToken,
      id_token: rotated.idToken,
      refresh_token: rotated.refreshToken,
      expires_in: 3600,
    }),
  )
  fixture.egress.mockResolvedValueOnce(chatGptAccounts())
  fixture.egress.mockResolvedValueOnce(new Response('expired', { status: 401 }))
  fixture.egress.mockResolvedValueOnce(chatGptAccounts())
  fixture.egress.mockResolvedValueOnce(
    imageReply(`${ACCESS_TOKEN} ${rotated.accessToken}`),
  )
  const reference = Buffer.from(PNG, 'base64')
  const reply = await fixture.request(
    imageForm({ prompt: PROMPT }, [new Blob([reference])]),
  )
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({
    imageBase64: PNG,
    revisedPrompt: '[redacted] [redacted]',
  })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(fixture.direct.mock.calls[0][0].url).toBe(
    'https://auth.openai.com/oauth/token',
  )
  const requests = fixture.egress.mock.calls.map(([request]) => request)
  expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
    codexTokenPaths.accounts,
    EDITS,
    codexTokenPaths.accounts,
    EDITS,
  ])
  expect(requests[1].headers.get('authorization')).toBe(
    `Bearer ${ACCESS_TOKEN}`,
  )
  const sent = requests[3]
  expect(sent.headers.get('authorization')).toBe(
    `Bearer ${rotated.accessToken}`,
  )
  expect(sent.headers.get('chatgpt-account-id')).toBe(codexAccount.accountId)
  const form = await sent.formData()
  const file = form.get('image[]')
  expect(form.get('model')).toBe('gpt-image-2')
  if (!file || typeof file === 'string')
    throw new Error('The request has no reference file.')
  expect(Buffer.from(await file.arrayBuffer())).toEqual(reference)
})

it('returns a login refusal when ChatGPT renewal fails', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  fixture.egress.mockResolvedValueOnce(chatGptAccounts())
  fixture.egress.mockResolvedValueOnce(new Response('expired', { status: 401 }))
  fixture.direct.mockResolvedValueOnce(
    new Response('refresh refused', { status: 401 }),
  )
  const refused = await fixture.request()
  expect(refused.status).toBe(403)
  expect(await refused.json()).toMatchObject({
    error: { code: 'image_login_refused' },
  })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(fixture.egress).toHaveBeenCalledTimes(2)
  const missing = await fixture.request()
  expect(missing.status).toBe(403)
  expect(await missing.json()).toMatchObject({
    error: { code: 'image_login_required' },
  })
})

it('returns a login refusal when ChatGPT rejects the renewed login', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  fixture.direct.mockResolvedValueOnce(
    Response.json({ access_token: 'renewed-bearer', expires_in: 3600 }),
  )
  fixture.egress.mockImplementation(async (request) =>
    new URL(request.url).pathname === codexTokenPaths.accounts
      ? chatGptAccounts()
      : new Response('refused', { status: 401 }),
  )
  const reply = await fixture.request()
  expect(reply.status).toBe(403)
  expect(await reply.json()).toMatchObject({
    error: { code: 'image_login_refused' },
  })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(fixture.egress).toHaveBeenCalledTimes(4)
})

it('refuses a ChatGPT routing destination outside ChatGPT', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  fixture.egress.mockResolvedValueOnce(
    chatGptAccounts('https://elsewhere.example.test'),
  )
  const refused = await fixture.request()
  expect(refused.status).toBe(502)
  expect(await refused.json()).toMatchObject({
    error: { code: 'image_upstream_unavailable' },
  })
  expect(fixture.direct).not.toHaveBeenCalled()
  expect(fixture.egress).toHaveBeenCalledTimes(1)
})

it('aborts the image fetch through egress when the caller disconnects', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const ready = deferred<AbortSignal>()
  fixture.egress.mockResolvedValueOnce(chatGptAccounts())
  fixture.egress.mockImplementationOnce(
    (request) =>
      new Promise((_, reject) => {
        request.signal.addEventListener(
          'abort',
          () => reject(request.signal.reason),
          { once: true },
        )
        ready.resolve(request.signal)
      }),
  )
  const controller = new AbortController()
  const reply = fixture.request(imageForm(), { signal: controller.signal })
  const upstreamSignal = await Promise.race([
    ready.promise,
    reply.then(() => {
      throw new Error('The request ended before it reached egress.')
    }),
  ])
  controller.abort()
  expect(upstreamSignal.aborted).toBe(true)
  expect((await reply).status).toBe(502)
  expect(fixture.egress).toHaveBeenCalledTimes(2)
})

it('does not start a paid request after the calling turn ends during account discovery', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const started = deferred<void>()
  const metadata = deferred<Response>()
  fixture.egress.mockImplementationOnce(() => {
    started.resolve()
    return metadata.promise
  })
  const reply = fixture.request()
  try {
    await Promise.race([
      started.promise,
      reply.then(() => {
        throw new Error('The request ended before account discovery.')
      }),
    ])
    await fixture.finish()
  } finally {
    metadata.resolve(chatGptAccounts())
  }
  const refused = await reply
  expect(refused.status).toBe(403)
  expect(await refused.json()).toMatchObject({
    error: { code: 'calling_turn_required' },
  })
  expect(fixture.egress).toHaveBeenCalledTimes(1)
})
