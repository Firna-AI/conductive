import { isRecord } from '../../http'
import { ProviderError, providerError } from '../errors'

/**
 * The stable Instabox error codes that a typed error may keep. Every other
 * code, and every provider message, stays out of the error. Logs keep these
 * codes too.
 */
export const INSTABOX_CODES = [
  'bad_request',
  'unknown_field',
  'spec_not_allowed',
  'missing_key',
  'malformed_key',
  'invalid_key',
  'expired_key',
  'revoked_key',
  'unauthenticated',
  'credit_exhausted',
  'spend_limit_reached',
  'subscription_required',
  'payment_method_required',
  'payment_failed',
  'missing_scope',
  'permission_denied',
  'account_disabled',
  'template_not_allowed',
  'not_found',
  'missing_parent',
  'operation_conflict',
  'idempotency_conflict',
  'machine_not_running',
  'delete_confirmation_required',
  'machine_cooldown',
  'max_run_disabled',
  'disk_too_small',
  'grow_needs_stop',
  'not_a_file',
  'too_large',
  'quota_exceeded',
  'rate_limited',
  'concurrency_limit',
  'restore_failed',
  'internal',
  'private_ports_unavailable',
  'no_capacity',
  'host_unavailable',
  'template_unavailable',
  'no_space',
] as const

type InstaboxCode = (typeof INSTABOX_CODES)[number]

/**
 * The fixed HTTP status of each code. A failed operation and a streamed
 * `error` event carry only the code, so this table gives their status.
 */
const CODE_STATUS: Readonly<Record<InstaboxCode, number>> = {
  bad_request: 400,
  unknown_field: 400,
  spec_not_allowed: 400,
  missing_key: 401,
  malformed_key: 401,
  invalid_key: 401,
  expired_key: 401,
  revoked_key: 401,
  unauthenticated: 401,
  credit_exhausted: 402,
  spend_limit_reached: 402,
  subscription_required: 402,
  payment_method_required: 402,
  payment_failed: 402,
  missing_scope: 403,
  permission_denied: 403,
  account_disabled: 403,
  template_not_allowed: 403,
  not_found: 404,
  missing_parent: 404,
  operation_conflict: 409,
  idempotency_conflict: 409,
  machine_not_running: 409,
  delete_confirmation_required: 409,
  machine_cooldown: 409,
  max_run_disabled: 409,
  disk_too_small: 409,
  grow_needs_stop: 409,
  not_a_file: 409,
  too_large: 413,
  quota_exceeded: 429,
  rate_limited: 429,
  concurrency_limit: 429,
  restore_failed: 500,
  internal: 503,
  private_ports_unavailable: 503,
  no_capacity: 503,
  host_unavailable: 503,
  template_unavailable: 503,
  no_space: 507,
}

function errorBody(value: unknown): Record<string, unknown> | null {
  return isRecord(value) && isRecord(value.error) ? value.error : null
}

/** The allowed code of an error body, or null. */
function instaboxCode(value: unknown): InstaboxCode | null {
  const code = errorBody(value)?.code
  return INSTABOX_CODES.find((candidate) => candidate === code) ?? null
}

function bodyRetrySeconds(value: unknown): number | null {
  const seconds = errorBody(value)?.retryAfterSeconds
  return typeof seconds === 'number' &&
    Number.isSafeInteger(seconds) &&
    seconds >= 0
    ? seconds
    : null
}

/** The typed error of an Instabox reply with an error status. */
export function instaboxError(
  response: Response,
  body: unknown,
): ProviderError {
  const base = providerError(response, null)
  return new ProviderError(
    base.kind,
    base.status,
    instaboxCode(body),
    base.retryAfterSeconds ?? bodyRetrySeconds(body),
  )
}

/**
 * The typed error of a failed operation or a streamed `error` event, from
 * the `Error` object that it carries. An unknown code gives 503.
 */
export function codedError(error: unknown): ProviderError {
  const body = { error }
  const code = instaboxCode(body)
  const status = code === null ? 503 : CODE_STATUS[code]
  const base = providerError(new Response(null, { status }), null)
  return new ProviderError(base.kind, status, code, bodyRetrySeconds(body))
}

export function invalidResponse(): never {
  throw new ProviderError('invalid_response', 502)
}

/** An operation that has not ended yet. The caller tries again later. */
export function pendingOperation(): never {
  throw new ProviderError('unavailable', 503)
}
