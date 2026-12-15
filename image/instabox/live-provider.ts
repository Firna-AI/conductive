import { isRecord } from '../../worker/http'
import { InstaboxClient } from '../../worker/sandbox/instabox/client'
import { InstaboxControl } from '../../worker/sandbox/instabox/control'
import { object } from '../live-input'
import type { InstaboxLiveConfiguration } from './live-input'
import { openLiveState } from './live-state'

/** The real adapter, its identity-only cleanup mode, and raw machine reads. */
export async function openLiveProvider(
  root: string,
  config: InstaboxLiveConfiguration,
) {
  const state = await openLiveState(root, config.stateDirectory)
  const options = {
    accountId: config.accountId,
    apiKey: config.apiKey,
    baseSnapshotId: config.baseSnapshotId,
    encryptionKey: config.encryptionKey,
    db: state.db,
    fetch: (request: Request) => fetch(request),
  }
  return {
    ...state,
    provider: new InstaboxClient(options),
    cleanupProvider: new InstaboxClient({
      ...options,
      allocationMode: 'cleanup',
    }),
    control: new InstaboxControl(config.apiKey, (request) => fetch(request)),
  }
}

export type LiveProvider = Awaited<ReturnType<typeof openLiveProvider>>

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : null
}

function flag(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

/** A short provider word, such as a state or a code. Nothing else is kept. */
export function word(value: unknown): string | null {
  return typeof value === 'string' && /^[A-Za-z0-9_.:@-]{1,80}$/.test(value)
    ? value
    : null
}

function date(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const time = Date.parse(value)
  return Number.isFinite(time) ? new Date(time).toISOString() : null
}

/** The safe facts of one raw machine object, with no message or token. */
export function machineFacts(machine: Record<string, unknown>) {
  const part = (value: unknown): Record<string, unknown> =>
    isRecord(value) ? value : {}
  const spec = part(machine.spec)
  const storage = part(machine.storage)
  const runtime = part(machine.runtime)
  const template = part(machine.template)
  const lastError = isRecord(machine.lastError) ? machine.lastError : null
  return {
    state: word(machine.state),
    deleteAtNull: machine.deleteAt === null || machine.deleteAt === undefined,
    archiveAtNull:
      machine.archiveAt === null || machine.archiveAt === undefined,
    autoSuspendAfterSeconds: count(machine.autoSuspendAfterSeconds),
    maxRunMinutes: count(machine.maxRunMinutes),
    runStartedAt: date(machine.runStartedAt),
    autoSuspendedAt: date(machine.autoSuspendedAt),
    cooldownUntil: date(machine.cooldownUntil),
    cooldownReason: word(machine.cooldownReason),
    persistentDiskGiB: count(spec.persistentDiskGiB),
    rootDiskGiB: count(spec.rootDiskGiB),
    vcpus: count(spec.vcpus),
    memMiB: count(spec.memMiB),
    storageSizeGiB: count(storage.sizeGiB),
    storageSynced: flag(storage.synced),
    ready: flag(runtime.ready),
    processesPreserved: flag(runtime.processesPreserved),
    template: `${word(template.id) ?? '-'}@${word(template.version) ?? '-'}`,
    guestUser: word(machine.guestUser),
    vault: flag(machine.vault),
    oomKills: count(machine.oomKills),
    abuseLock: Boolean(machine.abuseLock),
    lastErrorCode: lastError ? word(lastError.code) : null,
  }
}

export type MachineFacts = ReturnType<typeof machineFacts>

/** One raw read of a machine, with the clock of the API reply. */
export async function rawMachine(
  control: InstaboxControl,
  id: string,
): Promise<{ facts: MachineFacts; apiTime: number | null }> {
  const reply = await control.json({ operation: 'getMachine', machineId: id })
  const time = Date.parse(reply.headers.get('Date') ?? '')
  return {
    facts: machineFacts(object(reply.value)),
    apiTime: Number.isFinite(time) ? time : null,
  }
}
