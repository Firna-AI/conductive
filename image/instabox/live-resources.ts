import { rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  ProviderAllocationAbsent,
  ProviderError,
} from '../../worker/sandbox/errors'
import type {
  SandboxProvider,
  SandboxStart,
} from '../../worker/sandbox/provider'
import { CheckError } from '../live-input'
import { retrying, TTL_SECONDS, waitFor, waitState } from './live-command'
import type { InstaboxLiveConfiguration } from './live-input'

interface MachineEntry {
  kind: 'machine'
  key: string
  snapshotName: string | null
  id: string | null
  deleted: boolean
}
interface SnapshotEntry {
  kind: 'snapshot'
  name: string
  deleted: boolean
}
type Entry = MachineEntry | SnapshotEntry
type Cleanup = Pick<SandboxProvider, 'create' | 'delete' | 'deleteSnapshot'>

async function deleteKnown(operation: () => Promise<void>): Promise<void> {
  try {
    await operation()
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
  }
}

/**
 * The machines and snapshots of one run, saved before each create, so
 * cleanup finds them also after a failure.
 */
export class LiveResources {
  readonly entries: Entry[] = []
  private readonly config: InstaboxLiveConfiguration
  constructor(config: InstaboxLiveConfiguration) {
    this.config = config
  }

  private async persist(): Promise<void> {
    const temporary = join(this.config.output, 'resources.new')
    await writeFile(temporary, `${JSON.stringify(this.entries, null, 2)}\n`, {
      mode: 0o600,
    })
    await rename(temporary, join(this.config.output, 'resources.json'))
  }

  /** The same start for each attempt, so a replay matches the first one. */
  private start(entry: MachineEntry): SandboxStart {
    return {
      idempotencyKey: entry.key,
      name: entry.key,
      ttlSeconds: TTL_SECONDS,
      labels: { purpose: 'cnd-live', cnd_live_run: this.config.runId },
      ...(entry.snapshotName === null
        ? {}
        : { snapshotName: entry.snapshotName }),
    }
  }

  async create(
    provider: SandboxProvider,
    phase: string,
    env: Record<string, string>,
    snapshotName: string | null = null,
  ): Promise<string> {
    const entry: MachineEntry = {
      kind: 'machine',
      key: `${this.config.runId}-${phase}`,
      snapshotName,
      id: null,
      deleted: false,
    }
    this.entries.push(entry)
    await this.persist()
    const sandbox = await retrying(() =>
      provider.create({ ...this.start(entry), env }),
    )
    entry.id = sandbox.id
    await this.persist()
    await waitState(provider, sandbox.id, 'ready')
    return sandbox.id
  }

  async remove(provider: Cleanup, id: string): Promise<void> {
    await retrying(() => deleteKnown(() => provider.delete(id)))
    for (const entry of this.entries)
      if (entry.kind === 'machine' && entry.id === id) entry.deleted = true
    await this.persist()
  }

  async snapshot(
    provider: SandboxProvider,
    id: string,
    phase: string,
  ): Promise<string> {
    const name = `${this.config.runId}-${phase}`
    this.entries.push({ kind: 'snapshot', name, deleted: false })
    await this.persist()
    const saved = await retrying(() => provider.saveSnapshot(id, name))
    if (saved.status === 'failed')
      throw new CheckError('The snapshot save failed.')
    await waitFor(
      async () => {
        const snapshot = await retrying(() => provider.getSnapshot(name))
        if (snapshot.status === 'failed')
          throw new CheckError('The snapshot save failed.')
        return snapshot.status === 'ready' ? true : null
      },
      'the snapshot',
      1_800_000,
      10_000,
    )
    return name
  }

  async removeSnapshot(provider: Cleanup, name: string): Promise<void> {
    await retrying(() => deleteKnown(() => provider.deleteSnapshot(name)))
    for (const entry of this.entries)
      if (entry.kind === 'snapshot' && entry.name === name) entry.deleted = true
    await this.persist()
  }

  /** Deletes every resource left, newest first. Returns what stays. */
  async cleanup(provider: Cleanup): Promise<Entry[]> {
    const pending: Entry[] = []
    for (const entry of [...this.entries].reverse()) {
      if (entry.deleted) continue
      try {
        if (entry.kind === 'snapshot')
          await this.removeSnapshot(provider, entry.name)
        else {
          if (!entry.id) {
            try {
              entry.id = (await provider.create(this.start(entry))).id
              await this.persist()
            } catch (error) {
              if (error instanceof ProviderAllocationAbsent) {
                entry.deleted = true
                continue
              }
              throw error
            }
          }
          await this.remove(provider, entry.id)
        }
      } catch {
        pending.push(entry)
      }
    }
    await this.persist()
    return pending
  }
}
