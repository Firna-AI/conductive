import { ProviderError } from '../errors'

/**
 * Instabox gives machine IDs as `m_` and 26 characters. The adapter accepts a
 * DNS label with an optional `m_` prefix, so each ID is a safe route segment
 * and its port host label is a DNS label.
 */
const MACHINE_ID = /^(?:m_)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const SNAPSHOT_ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/
const OPERATION_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/

/** The fixed API origin of every Instabox call. */
export const INSTABOX_API_ORIGIN = 'https://api.instabox.sh'

/** The fixed domain of the port URLs. A reply never chooses a token destination. */
export const INSTABOX_PORT_DOMAIN = 'instabox.tech'

/** Whether a configured or stored snapshot ID is a safe route segment. */
export function validSnapshotId(value: string): boolean {
  return SNAPSHOT_ID.test(value)
}

/** A machine ID from the Worker's own records, before it enters a route. */
export function machineSegment(value: string): string {
  if (!MACHINE_ID.test(value)) throw new ProviderError('invalid_request', 400)
  return value
}

/** A machine ID from a provider reply. */
export function machineId(value: unknown, expected?: string): string {
  if (
    typeof value !== 'string' ||
    !MACHINE_ID.test(value) ||
    (expected !== undefined && value !== expected)
  )
    throw new ProviderError('invalid_response', 502)
  return value
}

export function snapshotSegment(value: string): string {
  if (!SNAPSHOT_ID.test(value)) throw new ProviderError('invalid_request', 400)
  return value
}

export function snapshotId(value: unknown): string {
  if (typeof value !== 'string' || !SNAPSHOT_ID.test(value))
    throw new ProviderError('invalid_response', 502)
  return value
}

export function operationId(value: unknown): string {
  if (typeof value !== 'string' || !OPERATION_ID.test(value))
    throw new ProviderError('invalid_response', 502)
  return value
}

export function operationSegment(value: string): string {
  if (!OPERATION_ID.test(value)) throw new ProviderError('invalid_request', 400)
  return value
}

/** The DNS label of the machine in its port hosts: the ID without `m_`. */
export function hostLabel(machine: string): string {
  return machineSegment(machine).replace(/^m_/, '')
}

/** The server-only origin of one port of a machine. */
export function portOrigin(machine: string, port: number): string {
  return `https://${port}-${hostLabel(machine)}.${INSTABOX_PORT_DOMAIN}`
}
