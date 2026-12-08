import { isRecord } from '../../http'
import { ProviderError } from '../errors'
import type { Sandbox, SandboxState } from '../provider'
import { secretToken } from '../machine/identity'
import { invalidResponse } from './errors'
import { machineId, operationId, portOrigin, snapshotId } from './identity'

const MACHINE_STATES = [
  'creating',
  'starting',
  'running',
  'stopping',
  'stopped',
  'suspending',
  'suspended',
  'resuming',
  'deleting',
  'deleted',
  'error',
] as const

export type InstaboxState = (typeof MACHINE_STATES)[number]

export interface InstaboxMachine {
  readonly id: string
  readonly state: InstaboxState
  readonly ready: boolean
  readonly operationId: string | null
  /** The start of the current run in Unix milliseconds, or null. */
  readonly runStartedAt: number | null
  readonly persistentDiskGiB: number
  /**
   * Whether the last start of a paused machine brought its programs back.
   * False: they could not come back, and the machine booted from its disks.
   * Null before any such start, or after a boot of a stopped machine.
   */
  readonly processesPreserved: boolean | null
  /** False while the state of a paused or stopped machine is still saved. */
  readonly synced: boolean | null
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : invalidResponse()
}

export function readMachine(
  value: unknown,
  expected?: string,
): InstaboxMachine {
  if (!isRecord(value) || !isRecord(value.runtime) || !isRecord(value.spec))
    return invalidResponse()
  const state = MACHINE_STATES.find((candidate) => candidate === value.state)
  const ready = value.runtime.ready
  const started = value.runStartedAt ?? null
  const runStartedAt =
    typeof started === 'string' ? Date.parse(started) : started
  if (
    state === undefined ||
    typeof ready !== 'boolean' ||
    (runStartedAt !== null &&
      (typeof runStartedAt !== 'number' || !Number.isFinite(runStartedAt)))
  )
    return invalidResponse()
  return {
    id: machineId(value.id, expected),
    state,
    ready,
    operationId:
      value.operationId === null || value.operationId === undefined
        ? null
        : operationId(value.operationId),
    runStartedAt,
    persistentDiskGiB: count(value.spec.persistentDiskGiB),
    processesPreserved: flag(value.runtime.processesPreserved),
    synced: isRecord(value.storage) ? flag(value.storage.synced) : null,
  }
}

/** An optional flag of a machine: absent or of another type reads as null. */
function flag(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

/** The app's state of a machine. A deleted machine is not found. */
export function sandboxState(machine: InstaboxMachine): SandboxState {
  switch (machine.state) {
    case 'running':
      return machine.ready ? 'ready' : 'provisioning'
    case 'creating':
    case 'starting':
    case 'resuming':
      return 'provisioning'
    case 'stopping':
    case 'suspending':
    case 'deleting':
      return 'archiving'
    case 'stopped':
    case 'suspended':
      return 'archived'
    case 'error':
      return 'error'
    case 'deleted':
      throw new ProviderError('not_found', 404)
  }
}

export function sandboxOf(machine: InstaboxMachine): Sandbox {
  return { id: machine.id, state: sandboxState(machine) }
}

export interface InstaboxOperation {
  readonly id: string
  readonly machineId: string
  readonly state: 'queued' | 'running' | 'succeeded' | 'failed'
  readonly error: unknown
  readonly machine: unknown
}

export function readOperation(value: unknown): InstaboxOperation {
  if (!isRecord(value)) return invalidResponse()
  const state = (['queued', 'running', 'succeeded', 'failed'] as const).find(
    (candidate) => candidate === value.state,
  )
  if (state === undefined) return invalidResponse()
  return {
    id: operationId(value.id),
    machineId: machineId(value.machineId),
    state,
    error: value.error ?? null,
    machine: value.machine,
  }
}

export function readSnapshot(value: unknown): {
  id: string
  status: 'ready' | 'pending' | 'failed'
} {
  if (!isRecord(value)) return invalidResponse()
  const status = (['ready', 'pending', 'failed'] as const).find(
    (candidate) => candidate === value.status,
  )
  return status === undefined
    ? invalidResponse()
    : { id: snapshotId(value.id), status }
}

/**
 * A private port reply. Its URL must be the fixed origin of the port, so a
 * reply never chooses where the token goes. The token is present only when
 * the publish created or replaced it.
 */
export function readPort(
  value: unknown,
  machine: string,
  port: number,
): { token: string | null } {
  if (
    !isRecord(value) ||
    value.port !== port ||
    value.access !== 'private' ||
    typeof value.url !== 'string' ||
    value.url.replace(/\/$/, '') !== portOrigin(machine, port)
  )
    return invalidResponse()
  return {
    token: value.token === undefined ? null : secretToken(value.token),
  }
}
