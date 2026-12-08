import type { AppEnv } from '../env'
import { configuredProviderAccount, keepsMemory } from '../sandbox/accounts'
import type { SandboxProvider, StopMode } from '../sandbox/provider'
import { warnWorker } from '../warnings'

/**
 * Writes the unsaved files of the sandbox to its disk before a memory stop.
 * Then a later cold boot that discards the memory loses no write, so only a
 * pause by the backstop of the provider can (instabox decision 16 C).
 */
export const FLUSH_COMMAND = 'timeout 60 sync'

/** A stop keeps memory only when asked and when the provider can keep it. */
export function sandboxStopMode(
  env: AppEnv,
  providerAccount: string,
  requested: StopMode,
): StopMode {
  return requested === 'memory' &&
    keepsMemory(configuredProviderAccount(env, providerAccount).kind)
    ? 'memory'
    : 'cold'
}

/** A failed flush warns, and the memory stop still goes on. */
export async function flushSandboxDisk(
  provider: Pick<SandboxProvider, 'runCommand'>,
  sandboxId: string,
): Promise<void> {
  try {
    const result = await provider.runCommand(sandboxId, FLUSH_COMMAND)
    if (result.exitCode === 0 && !result.timedOut) return
  } catch {
    // The warning below covers a failed call too.
  }
  warnWorker({ kind: 'memory_stop_unflushed' })
}
