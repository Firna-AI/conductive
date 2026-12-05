import type { GenerateImageResponse } from '../../src/shared/generated/GenerateImageResponse'
import { readImage } from '../../src/shared/images'
import { isRecord } from '../http'
import { readBoundedJson } from '../http/bounded-body'
import { imageError } from './image-errors'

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

async function refusal(response: Response) {
  const { status } = response
  if (status === 401 || status === 429 || status < 400 || status >= 500) {
    await response.body?.cancel().catch(() => undefined)
    if (status === 401) return imageError('image_login_refused')
    if (status === 429) return imageError('image_rate_limited')
    return imageError('image_upstream_unavailable')
  }
  const body = await readBoundedJson(response.body, 64 * 1024).catch(() => null)
  const error = isRecord(body) && isRecord(body.error) ? body.error : null
  const codes = [error?.code, error?.type].filter(
    (code): code is string => typeof code === 'string',
  )
  if (codes.some((code) => contentRefusals.has(code)))
    return imageError('image_refused')
  if (codes.some((code) => limitRefusals.has(code)))
    return imageError('image_rate_limited')
  if (status === 403) return imageError('image_login_refused')
  if (status === 400 || status === 422) return imageError('invalid_input')
  return imageError('image_upstream_unavailable')
}

function pngBase64(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 12 || value.length % 4 !== 0)
    return false
  const data = value.replace(/={1,2}$/, '')
  if (/[^A-Za-z0-9+/]/.test(data)) return false
  const signature = Uint8Array.from(atob(data.slice(0, 12)), (byte) =>
    byte.charCodeAt(0),
  )
  return readImage(signature)?.kind === 'png'
}

export async function readGeneratedImage(
  response: Response,
  privateValues: readonly string[],
): Promise<GenerateImageResponse> {
  if (!response.ok) throw await refusal(response)
  const value: unknown = await response.json().catch(() => null)
  const image: unknown =
    isRecord(value) && Array.isArray(value.data) ? value.data[0] : null
  if (!isRecord(image)) throw imageError('image_upstream_unavailable')
  const imageBase64 = image.b64_json
  if (!pngBase64(imageBase64)) throw imageError('image_upstream_unavailable')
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
