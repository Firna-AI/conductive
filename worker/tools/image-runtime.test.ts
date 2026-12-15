import { beforeAll, expect, it } from 'vitest'

import { agentLoginPath } from '../../src/shared/account'
import { MACHINE_PATHS, TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import {
  OUTER_MACHINE_ORIGIN,
  outerWorkerBundle,
} from '../chat/integration/outer-runtime.test-support'
import { OUTER_TOKEN } from '../chat/integration/outer-seed.test-support'
import { agentWriteFixture } from '../features/agent-session-writes.test-support'
import { imageForm, imageReply, PNG, PROMPT } from './image-route.test-support'

let bundle: string
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})

it('relays a raw multipart edit through the Worker runtime', async () => {
  const edits: Request[] = []
  const fixture = await agentWriteFixture(bundle, {
    outbound: async (request, fallback) => {
      if (request.url === 'https://api.openai.com/v1/images/edits') {
        edits.push(request)
        return imageReply()
      }
      return fallback(request)
    },
  })
  try {
    const saved = await fixture.request(agentLoginPath('codex'), {
      method: 'PUT',
      headers: { Cookie: fixture.cookies.memberCookie },
      body: JSON.stringify({
        agent: 'codex',
        kind: 'api-key',
        secret: 'runtime-only-image-key',
      }),
    })
    expect(saved.status).toBe(200)
    const bytes = Buffer.from(PNG, 'base64')
    const request = new Request(
      `${OUTER_MACHINE_ORIGIN}${MACHINE_PATHS.generateImage}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OUTER_TOKEN}`,
          [TOOL_TURN_HEADER]: fixture.sourceTurnId,
        },
        body: imageForm({ prompt: PROMPT }, [new Blob([bytes])]),
      },
    )
    const reply = await fixture.runtime.dispatchFetch(request.url, {
      method: request.method,
      headers: [...request.headers],
      body: await request.arrayBuffer(),
    })
    expect(reply.status).toBe(200)
    expect(await reply.json()).toEqual({ imageBase64: PNG })
    expect(edits).toHaveLength(1)
    expect(edits[0].headers.get('authorization')).toBe(
      'Bearer runtime-only-image-key',
    )
    const form = await edits[0].formData()
    const file = form.get('image[]')
    if (!file || typeof file === 'string')
      throw new Error('The runtime edit has no file.')
    expect(file.type).toBe('image/png')
    expect(Buffer.from(await file.arrayBuffer())).toEqual(bytes)
  } finally {
    await fixture.dispose()
  }
})
