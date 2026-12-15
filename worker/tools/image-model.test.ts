import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import {
  imageForm,
  imageRouteFixture,
  PROMPT,
} from './image-route.test-support'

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
    for (const [status, code, model, other] of [
      [400, 'model_not_found', 'gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'],
      [404, null, 'gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'],
      [400, 'model_not_found', 'gpt-image-2.6-flare', 'gpt-image-2.6-sunburst'],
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
      const reply = await fixture.request(imageForm({ prompt: PROMPT, model }))
      expect(reply.status).toBe(502)
      const body = await reply.json()
      expect(body).toMatchObject({
        error: {
          code: 'image_model_unavailable',
          message: `The image model ${model} is not available. A retry with it does not help. The other model ${other} can still work.`,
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
