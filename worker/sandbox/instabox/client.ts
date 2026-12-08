import type { HttpFetch } from '../../env'
import { ProviderError } from '../errors'
import type {
  CommandOffsets,
  PortMode,
  ProviderAllocationMode,
  SandboxProvider,
  SandboxStart,
  StopMode,
} from '../provider'
import { ResponseBudget } from '../machine/budgets'
import { readFileInfo } from '../machine/file-content'
import { readFile } from '../machine/files'
import { cleanupAllocation, createSandbox } from './allocation'
import { getCommandStatus, runCommand, startCommand } from './commands'
import type { InstaboxContext } from './context'
import { InstaboxControl } from './control'
import { writeEnvironment } from './environment'
import {
  deleteSandbox,
  getSandbox,
  setRunLimit,
  startSandbox,
  stopSandbox,
} from './lifecycle'
import { privatePort } from './ports'
import { guestSession } from './session'
import { deleteSnapshot, getSnapshot, saveSnapshot } from './snapshots'

export interface InstaboxClientOptions {
  accountId: string
  apiKey: string
  baseSnapshotId: string
  db: D1Database
  encryptionKey: string
  fetch: HttpFetch
  allocationMode?: ProviderAllocationMode
}

export class InstaboxClient implements SandboxProvider {
  private readonly context: InstaboxContext

  constructor(options: InstaboxClientOptions) {
    this.context = {
      accountId: options.accountId,
      baseSnapshotId: options.baseSnapshotId,
      db: options.db,
      encryptionKey: options.encryptionKey,
      fetch: options.fetch,
      allocationMode: options.allocationMode ?? 'active',
      control: new InstaboxControl(options.apiKey, options.fetch),
    }
  }

  private requireActive(): void {
    if (this.context.allocationMode === 'cleanup') unsupported()
  }

  create(input: SandboxStart) {
    if (this.context.allocationMode === 'cleanup')
      return cleanupAllocation(this.context, input)
    return createSandbox(this.context, input)
  }

  get(sandboxId: string) {
    return getSandbox(this.context, sandboxId)
  }

  async stop(sandboxId: string, mode: StopMode) {
    this.requireActive()
    return stopSandbox(this.context, sandboxId, mode)
  }

  async resume(
    id: string,
    env: Record<string, string>,
    ttl: number,
    mode: StopMode,
  ) {
    this.requireActive()
    await startSandbox(this.context, id, mode)
    const sandbox = await setRunLimit(this.context, id, ttl)
    await writeEnvironment(this.context, id, env)
    return sandbox
  }

  delete(sandboxId: string) {
    return deleteSandbox(this.context, sandboxId)
  }

  async setAutoStop(sandboxId: string, ttl: number) {
    this.requireActive()
    return setRunLimit(this.context, sandboxId, ttl)
  }

  async saveSnapshot(sandboxId: string, name: string) {
    this.requireActive()
    return saveSnapshot(this.context, sandboxId, name)
  }

  getSnapshot(name: string) {
    return getSnapshot(this.context, name)
  }

  deleteSnapshot(name: string) {
    return deleteSnapshot(this.context, name)
  }

  async privatePort(sandboxId: string, port: number, mode: PortMode) {
    this.requireActive()
    return privatePort(this.context, sandboxId, port, mode)
  }

  desktop: SandboxProvider['desktop'] = async () => unsupported()
  fork: SandboxProvider['fork'] = async () => unsupported()

  async fileInfo(sandboxId: string, path: string) {
    this.requireActive()
    const { files } = await guestSession(this.context, sandboxId)
    return readFileInfo(files, path, new ResponseBudget('sandbox'), 'user')
  }

  async readFile(sandboxId: string, path: string, maxBytes: number) {
    this.requireActive()
    const { files } = await guestSession(this.context, sandboxId)
    return readFile(files, path, maxBytes)
  }

  async runCommand(sandboxId: string, command: string) {
    this.requireActive()
    return runCommand(this.context, sandboxId, command)
  }

  async startCommand(sandboxId: string, command: string) {
    this.requireActive()
    return startCommand(this.context, sandboxId, command)
  }

  async getCommandStatus(
    sandboxId: string,
    processId: number,
    offsets: CommandOffsets,
  ) {
    this.requireActive()
    return getCommandStatus(this.context, sandboxId, processId, offsets)
  }
}

/** Desktop and fork stay unsupported on Instabox. */
function unsupported(): never {
  throw new ProviderError('unavailable', 501, 'unsupported_operation')
}
