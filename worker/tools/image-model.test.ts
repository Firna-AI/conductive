import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import { imageRouteFixture } from './image-route.test-support'

const API_GENERATIONS = 'https://api.openai.com/v1/images/generations'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('maps an unavailable image model to a non-retryable image error', async () => {
  const fixture = await imageRouteFixture(harness)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  try {
    for (const [status, code] of [
      [400, 'model_not_found'],
      [404, null],
    ] as const) {
      fixture.direct.mockResolvedValueOnce(
        Response.json(
          {
            error: {
              code,
              message: `${fixture.apiKey} ${API_GENERATIONS}`,
            },
          },
          { status },
        ),
      )
      const reply = await fixture.request()
      expect(reply.status).toBe(502)
      const body = await reply.json()
      expect(body).toMatchObject({
        error: {
          code: 'image_model_unavailable',
          message: 'The image model is not available. A retry does not help.',
        },
      })
      expect(JSON.stringify(body)).not.toContain(fixture.apiKey)
    }
    expect(warn.mock.calls).toEqual([
      [
        {
          kind: 'image_model_unavailable',
          message: 'The configured image model is unavailable.',
        },
      ],
      [
        {
          kind: 'image_model_unavailable',
          message: 'The configured image model is unavailable.',
        },
      ],
    ])
  } finally {
    warn.mockRestore()
  }
})
