import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { MACHINE_PATHS } from '../../src/shared/agent-tools'
import { IMAGE_REQUEST_MAX_BYTES } from '../../src/shared/agent-images'
import {
  preferChatOrgLogin,
  removePersonalLogin,
  saveChatOrgLogin,
} from '../chat/org-login.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  imageForm,
  imageReply,
  imageRouteFixture,
  PNG,
  PROMPT,
} from './image-route.test-support'

const API_GENERATIONS = 'https://api.openai.com/v1/images/generations'
const REFERENCE_BYTES = 20 * 1024 * 1024

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('generates on the caller’s Codex API key from a Claude turn', async () => {
  const fixture = await imageRouteFixture(harness)
  fixture.direct.mockResolvedValueOnce(
    imageReply(`A red cube. ${fixture.apiKey} ${API_GENERATIONS}`),
  )
  const response = await fixture.request(
    imageForm({
      prompt: PROMPT,
      model: 'gpt-image-2.6-flare',
      background: 'transparent',
      senderId: fixture.owner.id,
    }),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({
    imageBase64: PNG,
    revisedPrompt: 'A red cube. [redacted] [redacted]',
  })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(fixture.egress).not.toHaveBeenCalled()
  const [[sent]] = fixture.direct.mock.calls
  expect(sent.url).toBe(API_GENERATIONS)
  expect(sent.redirect).toBe('manual')
  expect(sent.headers.get('authorization')).toBe(`Bearer ${fixture.apiKey}`)
  expect(sent.headers.get('chatgpt-account-id')).toBeNull()
  expect(await sent.json()).toEqual({
    model: 'gpt-image-2.6-flare',
    background: 'opaque',
    prompt: PROMPT,
    size: 'auto',
    quality: 'auto',
  })
})

it('uses the preferred org Codex key for the paid image request', async () => {
  const fixture = await imageRouteFixture(harness)
  const secret = 'preferred-org-image-key'
  await saveChatOrgLogin(harness, fixture, { agent: 'codex', secret })
  await preferChatOrgLogin(harness, fixture, true, 'codex')

  const reply = await fixture.request()
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({ imageBase64: PNG })
  expect(fixture.egress).not.toHaveBeenCalled()
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  const [[sent]] = fixture.direct.mock.calls
  expect(sent.headers.get('authorization')).toBe(`Bearer ${secret}`)
  expect(sent.headers.get('authorization')).not.toBe(`Bearer ${fixture.apiKey}`)
})

it('refuses images when a preferred org endpoint takes precedence', async () => {
  const fixture = await imageRouteFixture(harness)
  await saveChatOrgLogin(harness, fixture, {
    agent: 'codex',
    endpoint: 'https://endpoint.example.test/v1',
  })
  await preferChatOrgLogin(harness, fixture, true, 'codex')

  const reply = await fixture.request()
  expect(reply.status).toBe(403)
  expect(await reply.json()).toMatchObject({
    error: { code: 'image_login_required' },
  })
  expect(fixture.direct).not.toHaveBeenCalled()
  expect(fixture.egress).not.toHaveBeenCalled()
})

it('sends four raw reference files at the combined byte limit to OpenAI edits', async () => {
  const fixture = await imageRouteFixture(harness)
  const png = Buffer.from(PNG, 'base64')
  const jpeg = new Uint8Array([255, 216, 255, 1])
  const webp = new TextEncoder().encode('RIFF1234WEBP')
  const lastSize = REFERENCE_BYTES - png.length - jpeg.length - webp.length
  const last = new Uint8Array(lastSize)
  last.set(png)
  last[lastSize - 1] = 67
  const reply = await fixture.request(
    imageForm({ prompt: PROMPT, size: '1536x1024', quality: 'high' }, [
      new Blob([png]),
      new Blob([jpeg]),
      new Blob([webp]),
      new Blob([last]),
    ]),
  )
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({ imageBase64: PNG })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  const [[sent]] = fixture.direct.mock.calls
  expect(sent.url).toBe('https://api.openai.com/v1/images/edits')
  const form = await sent.formData()
  expect(form.get('model')).toBe('gpt-image-2.6-sunburst')
  expect(form.get('background')).toBe('opaque')
  expect(form.get('prompt')).toBe(PROMPT)
  expect(form.get('size')).toBe('1536x1024')
  expect(form.get('quality')).toBe('high')
  const files = form
    .getAll('image[]')
    .filter((part) => typeof part !== 'string')
  expect(files.map(({ type, size }) => [type, size])).toEqual([
    ['image/png', png.length],
    ['image/jpeg', jpeg.length],
    ['image/webp', webp.length],
    ['image/png', lastSize],
  ])
  expect(new Uint8Array(await files[1].arrayBuffer())).toEqual(jpeg)
  expect(new Uint8Array(await files[2].arrayBuffer())).toEqual(webp)
  expect(new Uint8Array(await files[3].slice(-1).arrayBuffer())).toEqual(
    new Uint8Array([67]),
  )
})

it('requires the machine method, workspace token, running turn, and current sender', async () => {
  const fixture = await imageRouteFixture(harness)
  const wrongMethod = await fixture.request(null, { method: 'GET' })
  expect(wrongMethod.status).toBe(405)
  expect(wrongMethod.headers.get('allow')).toBe('POST')
  for (const [options, status, code] of [
    [{ token: null }, 401, 'workspace_token_invalid'],
    [{ turnId: null }, 403, 'calling_turn_required'],
    [{ turnId: 'another-turn' }, 403, 'calling_turn_required'],
  ] as const) {
    const response = await fixture.request(imageForm(), options)
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ error: { code } })
  }
  await fixture.env.DB.prepare(
    'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
  )
    .bind(fixture.org.id, fixture.member.id)
    .run()
  const refused = await fixture.request()
  expect(refused.status).toBe(403)
  expect(await refused.json()).toMatchObject({
    error: { code: 'membership_required' },
  })
  expect(fixture.direct).not.toHaveBeenCalled()
  expect(fixture.egress).not.toHaveBeenCalled()
})

it('checks the current sender login again during a running turn', async () => {
  const fixture = await imageRouteFixture(harness)
  expect(fixture.turn.imageTool).toBe(true)
  await removePersonalLogin(harness, fixture.member.id, 'codex')
  const missing = await fixture.request()
  expect(missing.status).toBe(403)
  expect(await missing.json()).toMatchObject({
    error: { code: 'image_login_required' },
  })
  await fixture.connectEndpoint()
  const wrongKind = await fixture.request()
  expect(wrongKind.status).toBe(403)
  expect(await wrongKind.json()).toMatchObject({
    error: { code: 'image_login_required' },
  })
  expect(fixture.direct).not.toHaveBeenCalled()
  expect(fixture.egress).not.toHaveBeenCalled()
})

it('keeps both image paths outside the turn-token model gateway', async () => {
  const fixture = await imageRouteFixture(harness)
  for (const action of ['generations', 'edits']) {
    const reply = await fixture.request(imageForm(), {
      path: `${MACHINE_PATHS.codexGateway}/backend-api/codex/images/${action}`,
      token: fixture.turn.credential.token,
    })
    expect(reply.status).toBe(404)
    expect(await reply.json()).toMatchObject({
      error: { code: 'model_route_not_found' },
    })
  }
  expect(fixture.egress).not.toHaveBeenCalled()
})

it('maps provider failures without returning or logging private error data', async () => {
  const fixture = await imageRouteFixture(harness)
  const warn = vi.spyOn(console, 'warn')
  try {
    for (const [upstreamStatus, providerCode, status, code] of [
      [400, 'invalid_size', 400, 'invalid_input'],
      [400, 'content_policy_violation', 400, 'image_refused'],
      [401, 'invalid_api_key', 403, 'image_login_refused'],
      [429, null, 429, 'image_rate_limited'],
      [400, 'insufficient_quota', 429, 'image_rate_limited'],
      [503, null, 502, 'image_upstream_unavailable'],
    ] as const) {
      fixture.direct.mockResolvedValueOnce(
        Response.json(
          {
            error: {
              code: providerCode,
              message: `${fixture.apiKey} ${API_GENERATIONS}`,
            },
          },
          {
            status: upstreamStatus,
            headers: { 'x-request-id': fixture.apiKey },
          },
        ),
      )
      const reply = await fixture.request()
      expect(reply.status, providerCode ?? code).toBe(status)
      const text = await reply.text()
      expect(JSON.parse(text)).toMatchObject({ error: { code } })
      expect(text).not.toContain(fixture.apiKey)
      expect(text).not.toContain(API_GENERATIONS)
      expect(reply.headers.has('x-request-id')).toBe(false)
    }
    fixture.direct.mockRejectedValueOnce(
      new Error(`${fixture.apiKey} ${API_GENERATIONS}`),
    )
    fixture.direct.mockResolvedValueOnce(
      Response.json({ data: [{ b64_json: 'c2VjcmV0LXRleHQ=' }] }),
    )
    for (const scenario of ['network failure', 'malformed image']) {
      const reply = await fixture.request()
      expect(reply.status, scenario).toBe(502)
      expect(await reply.json()).toMatchObject({
        error: { code: 'image_upstream_unavailable' },
      })
    }
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

it('rejects an upload above the image route body budget', async () => {
  const fixture = await imageRouteFixture(harness)
  const oversized = new Blob([new Uint8Array(IMAGE_REQUEST_MAX_BYTES)], {
    type: 'image/png',
  })
  const tooLarge = await fixture.request(
    imageForm({ prompt: PROMPT }, [oversized]),
  )
  expect(tooLarge.status).toBe(413)
  expect(await tooLarge.json()).toMatchObject({
    error: { code: 'body_too_large' },
  })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
})

it('refuses a provider PNG with only its header', async () => {
  const fixture = await imageRouteFixture(harness)
  const header = Buffer.from(PNG, 'base64').subarray(0, 33)
  fixture.direct.mockResolvedValueOnce(
    Response.json({ data: [{ b64_json: header.toString('base64') }] }),
  )
  const reply = await fixture.request()
  expect(reply.status).toBe(502)
  expect(await reply.json()).toMatchObject({
    error: { code: 'image_upstream_unavailable' },
  })
})
