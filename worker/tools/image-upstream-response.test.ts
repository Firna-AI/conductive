import { expect, it } from 'vitest'

import { PNG } from './image-route.test-support'
import { readGeneratedImage } from './image-upstream-response'

it('refuses a valid image in an upstream JSON body above the byte limit', async () => {
  const first = new TextEncoder().encode(
    JSON.stringify({ data: [{ b64_json: PNG }] }),
  )
  const whitespace = new Uint8Array(1024 * 1024).fill(32)
  let blocks = 0
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(first)
    },
    pull(controller) {
      if (blocks++ === 32) controller.close()
      else controller.enqueue(whitespace)
    },
  })

  await expect(
    readGeneratedImage(
      new Response(body),
      new AbortController().signal,
      [],
      'gpt-image-2.6-sunburst',
    ),
  ).rejects.toMatchObject({
    status: 502,
    code: 'image_upstream_unavailable',
  })
})
