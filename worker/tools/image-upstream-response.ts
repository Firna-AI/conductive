import type { GenerateImageResponse } from '../../src/shared/generated/GenerateImageResponse'
import { isRecord } from '../http'
import { warnWorker } from '../warnings'
import { imageError } from './image-errors'
import { completePngBase64 } from './image-png'

const IMAGE_REPLY_BYTES = 32 * 1024 * 1024

const contentRefusals = new Set([
  'content_policy_violation',
  'moderation_blocked',
  'safety_violation',
  'safety_violations',
])
const limitRefusals = new Set([
  'billing_hard_limit_reached',
  'insufficient_quota',
  'rate_limit_exceeded',
  'usage_limit_reached',
])
const modelRefusals = new Set([
  'model_not_found',
  'model_unavailable',
  'model_not_available',
  'invalid_model',
  'unsupported_model',
])

export async function readImageJson(
  response: Response,
  budget: number,
  signal: AbortSignal,
): Promise<unknown> {
  if (!response.body) throw imageError('image_upstream_unavailable')
  let remaining = budget
  const budgeted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        remaining -= chunk.byteLength
        if (remaining < 0) throw imageError('image_upstream_unavailable')
        controller.enqueue(chunk)
      },
    }),
    { signal },
  )
  return new Response(budgeted).json()
}

async function refusal(response: Response, signal: AbortSignal, model: string) {
  const { status } = response
  if (status === 401 || status === 429 || status < 400 || status >= 500) {
    await response.body?.cancel().catch(() => undefined)
    if (status === 401) return imageError('image_login_refused')
    if (status === 429) return imageError('image_rate_limited')
    return imageError('image_upstream_unavailable')
  }
  const body = await readImageJson(response, 64 * 1024, signal).catch(
    () => null,
  )
  const error = isRecord(body) && isRecord(body.error) ? body.error : null
  const codes = [error?.code, error?.type].filter(
    (code): code is string => typeof code === 'string',
  )
  if (status === 404 || codes.some((code) => modelRefusals.has(code))) {
    warnWorker({ kind: 'image_model_unavailable' })
    const other =
      model === 'gpt-image-2.6-flare'
        ? 'gpt-image-2.6-sunburst'
        : 'gpt-image-2.6-flare'
    return imageError(
      'image_model_unavailable',
      `The image model ${model} is not available. A retry with it does not help. The other model ${other} can still work.`,
    )
  }
  if (codes.some((code) => contentRefusals.has(code)))
    return imageError('image_refused')
  if (codes.some((code) => limitRefusals.has(code)))
    return imageError('image_rate_limited')
  if (status === 403) return imageError('image_login_refused')
  if (status === 400 || status === 422) return imageError('invalid_input')
  return imageError('image_upstream_unavailable')
}

export async function readGeneratedImage(
  response: Response,
  signal: AbortSignal,
  privateValues: readonly string[],
  model: string,
): Promise<GenerateImageResponse> {
  if (!response.ok) throw await refusal(response, signal, model)
  const value = await readImageJson(response, IMAGE_REPLY_BYTES, signal).catch(
    () => null,
  )
  const image: unknown =
    isRecord(value) && Array.isArray(value.data) ? value.data[0] : null
  if (!isRecord(image)) throw imageError('image_upstream_unavailable')
  const imageBase64 = image.b64_json
  if (!completePngBase64(imageBase64))
    throw imageError('image_upstream_unavailable')
  const redactions = privateValues
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  if (redactions.some((value) => imageBase64.includes(value)))
    throw imageError('image_upstream_unavailable')
  const revisedPrompt = image.revised_prompt
  return {
    imageBase64,
    ...(typeof revisedPrompt === 'string' && {
      revisedPrompt: redactions.reduce(
        (text, secret) => text.replaceAll(secret, '[redacted]'),
        revisedPrompt,
      ),
    }),
  }
}
