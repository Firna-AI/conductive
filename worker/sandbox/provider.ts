export const SANDBOX_STATES = [
  'init',
  'provisioning',
  'provisioned',
  'cloning',
  'ready',
  'idle',
  'running',
  'archiving',
  'archived',
  'error',
  'cancelled',
] as const

export type SandboxState = (typeof SANDBOX_STATES)[number]
export type ProviderAllocationMode = 'active' | 'cleanup'

/**
 * How a stop treats the running programs, and how a resume treats the
 * memory that a stop kept. `cold` ends every process at a stop, and boots
 * from the disk at a resume. `memory` keeps the processes at a stop, and
 * brings them back at a resume when the sandbox holds them. Only a provider
 * whose kind keeps memory accepts a `memory` stop, as `keepsMemory` says.
 */
export type StopMode = 'cold' | 'memory'

export interface Sandbox {
  id: string
  state: SandboxState
  hydrated?: boolean
}

export interface SandboxStart {
  name?: string
  snapshotName?: string
  env?: Record<string, string>
  labels?: Record<string, string>
  ttlSeconds: number
  idempotencyKey: string
}

/** A part of a create request that a provider reports for the step records. */
export type CreatePart =
  'snapshot' | 'dispatch' | 'boot' | 'disk' | 'environment'

/**
 * Times the parts of one create request. Only Instabox reports parts
 * today. A provider that reports none still creates as before.
 */
export interface CreateObserver {
  part<T>(name: CreatePart, call: () => Promise<T>): Promise<T>
}

export interface SavedSnapshot {
  name: string
  sourceSandboxId: string
  status: 'saving' | 'ready' | 'failed'
}

export interface CommandResult {
  exitCode: number | null
  stdout: string
  stderr: string
  timedOut: boolean
}

export interface StartedCommand {
  processId: number
}

/** Persist these provider byte offsets, rather than counting output characters. */
export interface CommandOffsets {
  stdoutOffset: number
  stderrOffset: number
}

export interface CommandStatus extends CommandOffsets {
  processId: number
  state: 'running' | 'exited' | 'lost'
  running: boolean
  exitCode: number | null
  /** Null when the provider does not report a timeout outcome. */
  timedOut: boolean | null
  stdout: string
  stderr: string
  stdoutNextOffset: number
  stderrNextOffset: number
  more: boolean
}

interface SandboxFile {
  path: string
  sizeBytes: number
  encoding: 'utf-8' | 'base64'
  content: string
}

export type SandboxFileRead =
  | { kind: 'file'; file: SandboxFile }
  | { kind: 'too_large'; sizeBytes: number; limitBytes: number }

export interface SandboxFileInfo {
  path: string
  sizeBytes: number
  isDirectory: boolean
}

export type PortMode = 'localhost' | 'network'
export interface PortCredential {
  readonly headers: Readonly<Record<string, string>>
  readonly stripCookies: readonly string[]
  readonly stripHeaders: readonly string[]
  readonly stripQueryParameters: readonly string[]
}

export interface PrivatePort {
  origin: string
  credential: PortCredential
}
export type SandboxDesktop =
  { kind: 'ready'; url: string } | { kind: 'starting' }

/** Internal server interface. Callers must authorize the org and its resource first. */
export interface SandboxProvider {
  privatePort(
    sandboxId: string,
    port: number,
    mode: PortMode,
  ): Promise<PrivatePort>
  desktop(sandboxId: string): Promise<SandboxDesktop>
  fileInfo(sandboxId: string, path: string): Promise<SandboxFileInfo>
  readFile(
    sandboxId: string,
    path: string,
    maxBytes: number,
  ): Promise<SandboxFileRead>
  create(input: SandboxStart, observer?: CreateObserver): Promise<Sandbox>
  get(sandboxId: string): Promise<Sandbox>
  stop(sandboxId: string, mode: StopMode): Promise<Sandbox>
  resume(
    sandboxId: string,
    env: Record<string, string>,
    ttlSeconds: number,
    mode: StopMode,
  ): Promise<Sandbox>
  fork(sandboxId: string, input: SandboxStart): Promise<Sandbox>
  delete(sandboxId: string): Promise<void>
  setAutoStop(sandboxId: string, ttlSeconds: number): Promise<Sandbox>
  /** A save can stop the sandbox first. The sandbox can stay stopped after the save. */
  saveSnapshot(sandboxId: string, name: string): Promise<SavedSnapshot>
  getSnapshot(name: string): Promise<SavedSnapshot>
  deleteSnapshot(name: string): Promise<void>
  runCommand(sandboxId: string, command: string): Promise<CommandResult>
  startCommand(sandboxId: string, command: string): Promise<StartedCommand>
  getCommandStatus(
    sandboxId: string,
    processId: number,
    offsets: CommandOffsets,
  ): Promise<CommandStatus>
}
