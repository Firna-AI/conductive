import { ProviderError } from '../errors'

/** Validates the E2B snapshot identifier used in its control routes. */
export function snapshotId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9/_.:-]*$/.test(value))
    throw new ProviderError('invalid_response', 502)
  return value
}
