import probeSource from './live-probe.py?raw'
import { shellQuote, writeFileCommand } from '../../worker/lifecycle/commands'
import { ProviderError } from '../../worker/sandbox/errors'
import type {
  CommandResult,
  SandboxProvider,
  SandboxState,
} from '../../worker/sandbox/provider'
import { CheckError, object } from '../live-input'

/**
 * The folder of the probe files. On the Instabox base, `/tmp` lies on the
 * root disk, so a step that fills `/` uploads no probe until it frees the
 * disk.
 */
export const probeDirectory = '/tmp/cnd-live'
export const HOME = '/home/user'
export const TTL_SECONDS = 1800

export type LiveSandbox = Pick<
  SandboxProvider,
  | 'runCommand'
  | 'startCommand'
  | 'getCommandStatus'
  | 'readFile'
  | 'fileInfo'
  | 'get'
  | 'resume'
  | 'setAutoStop'
>

export function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

/** Runs a command and requires exit code 0. Its output stays private. */
export async function command(
  provider: Pick<SandboxProvider, 'runCommand'>,
  id: string,
  source: string,
  description = 'A probe command',
): Promise<string> {
  const result = await provider.runCommand(id, source)
  if (result.exitCode !== 0 || result.timedOut)
    throw new CheckError(`${description} failed with exit ${result.exitCode}.`)
  return result.stdout
}

/** A command result that may fail, for checks that expect a failure. */
export async function commandResult(
  provider: Pick<SandboxProvider, 'runCommand'>,
  id: string,
  source: string,
): Promise<CommandResult | null> {
  try {
    return await provider.runCommand(id, source)
  } catch {
    return null
  }
}

export async function upload(
  provider: Pick<SandboxProvider, 'runCommand'>,
  id: string,
  name: string,
  text: string,
): Promise<string> {
  const path = `${probeDirectory}/${name}`
  await command(
    provider,
    id,
    `mkdir -p ${probeDirectory}\n${writeFileCommand(path, text, '700')}`,
    'The probe upload',
  )
  return path
}

/** The last JSON line of a command, because a login shell may print first. */
export function lastJson(stdout: string): Record<string, unknown> {
  const line = stdout.trim().split('\n').at(-1) ?? ''
  try {
    return object(JSON.parse(line))
  } catch {
    throw new CheckError('A probe printed no JSON object.')
  }
}

export async function probe(
  provider: Pick<SandboxProvider, 'runCommand'>,
  id: string,
  mode: string,
  arguments_: readonly string[] = [],
): Promise<Record<string, unknown>> {
  const path = await upload(provider, id, 'live-probe.py', probeSource)
  return lastJson(
    await command(
      provider,
      id,
      ['/usr/bin/python3', path, mode, ...arguments_].map(shellQuote).join(' '),
      `The ${mode} probe`,
    ),
  )
}

export async function waitFor<T>(
  read: () => Promise<T | null>,
  description: string,
  timeoutMs: number,
  intervalMs = 2_000,
): Promise<T> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const value = await read()
    if (value !== null) return value
    await sleep(intervalMs)
  }
  throw new CheckError(`Timed out while waiting for ${description}.`)
}

export async function waitState(
  provider: Pick<SandboxProvider, 'get'>,
  id: string,
  state: SandboxState,
  timeoutMs = 600_000,
): Promise<void> {
  await waitFor(
    async () => {
      const sandbox = await provider.get(id)
      if (sandbox.state === 'error')
        throw new CheckError('The machine entered an error state.')
      return sandbox.state === state ? true : null
    },
    `the ${state} state`,
    timeoutMs,
  )
}

/** Retries a call that Instabox answers with a retryable 503 or 409. */
export async function retrying<T>(
  call: () => Promise<T>,
  attempts = 8,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call()
    } catch (error) {
      const retryable =
        error instanceof ProviderError &&
        (error.status === 503 ||
          (error.status === 409 && error.providerCode === 'operation_conflict'))
      if (!retryable || attempt >= attempts) throw error
      await sleep(Math.min(30, error.retryAfterSeconds ?? 5) * 1000)
    }
  }
}

/** Starts a machine that does not run, and moves its backstop forward. */
export async function ensureRunning(
  provider: LiveSandbox,
  id: string,
  env: Record<string, string>,
): Promise<void> {
  const sandbox = await provider.get(id)
  if (sandbox.state !== 'ready')
    await retrying(() => provider.resume(id, env, TTL_SECONDS, 'memory'))
  await waitState(provider, id, 'ready')
  await retrying(() => provider.setAutoStop(id, TTL_SECONDS))
}

export async function bootId(
  provider: Pick<SandboxProvider, 'runCommand'>,
  id: string,
): Promise<string> {
  const value = (
    await command(provider, id, 'cat /proc/sys/kernel/random/boot_id')
  ).trim()
  if (!/^[0-9a-f-]{36}$/.test(value))
    throw new CheckError('The boot ID has an invalid shape.')
  return value
}

/** The detached supervisor output of a command, read from saved offsets. */
export async function readDetached(
  provider: Pick<SandboxProvider, 'getCommandStatus'>,
  id: string,
  processId: number,
  offsets: { stdoutOffset: number; stderrOffset: number },
) {
  const status = await provider.getCommandStatus(id, processId, offsets)
  return {
    status,
    next: {
      stdoutOffset: status.stdoutNextOffset,
      stderrOffset: status.stderrNextOffset,
    },
  }
}
