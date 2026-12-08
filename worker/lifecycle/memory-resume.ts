import type { CommandResult } from '../sandbox/provider'
import { warnWorker } from '../warnings'
import { WarningId } from '../warning-values'
import { RUNNER_RESTART_COMMAND } from './image-software'
import { STARTUP_DIGEST_FILE, STARTUP_SCOPE } from './startup-unit'
import { WorkspaceStartError } from './workspace-start'

/**
 * Reads what a memory resume kept. The startup command writes its ready
 * mark on the tmpfs of `/run`, so only a machine whose memory came back
 * still has it. A lost memory, such as an Instabox start that reports
 * `processesPreserved: false`, boots with an empty `/run` and counts as a
 * cold resume.
 */
export const MEMORY_PROBE_COMMAND = [
  'if [ -e /run/conductive/workspace-ready ]; then echo kept; else echo cold; exit 0; fi',
  `if sudo -n -- systemctl is-active --quiet -- ${STARTUP_SCOPE}; then echo running; else echo ended; fi`,
  `cat -- ${STARTUP_DIGEST_FILE} 2>/dev/null || :`,
].join('\n')

/**
 * The runner of the sandbox ends each turn that the app ended, reads its
 * settings from the env file again in place, and connects again. Its agent
 * programs keep running (instabox decisions 7 G and 14 B).
 */
export const RUNNER_MEMORY_RESUME_COMMAND =
  'sudo -n -- timeout 60 conductive runner memory-resume'

/** What a resume with memory found in the machine. */
export interface KeptMemory {
  /** False: the machine booted from its disk, so it is a cold resume. */
  readonly programs: boolean
  /** `keep`: the programs of the unchanged startup script still run. */
  readonly script: 'keep' | 'run'
}

type MemoryProbe =
  { kept: false } | { kept: true; scriptRunning: boolean; digest: string }

export function readMemoryProbe(result: CommandResult): MemoryProbe {
  if (result.exitCode !== 0 || result.timedOut) return { kept: false }
  const [state, script, digest = ''] = result.stdout.split('\n')
  if (state !== 'kept' || (script !== 'running' && script !== 'ended'))
    return { kept: false }
  return {
    kept: true,
    scriptRunning: script === 'running',
    digest: digest.trim(),
  }
}

function succeeded(result: CommandResult): boolean {
  return result.exitCode === 0 && !result.timedOut
}

/**
 * Runs after the resume wrote the env file. A runner that cannot read its
 * settings in place, such as an older one, gets a restart of its unit, as
 * the automatic restart does (design call 25). The log names the path.
 */
async function resumeRunner(
  run: (command: string) => Promise<CommandResult>,
  workspaceId: string,
): Promise<void> {
  const inPlace = succeeded(await run(RUNNER_MEMORY_RESUME_COMMAND))
  if (!inPlace && !succeeded(await run(RUNNER_RESTART_COMMAND)))
    throw new WorkspaceStartError(null)
  warnWorker({
    kind: 'runner_memory_resume',
    workspaceId: WarningId.checked(workspaceId),
    path: inPlace ? 'in-place' : 'restarted',
  })
}

/**
 * Checks a resume with memory. When the programs came back, the runner
 * reads its settings again, and the startup script runs again only when
 * none of its programs still run or when it changed since its last run
 * (instabox decision 9 E and design call 26).
 */
export async function resumeKeptMemory(
  run: (command: string) => Promise<CommandResult>,
  workspaceId: string,
  scriptDigest: string,
): Promise<KeptMemory> {
  const probe = readMemoryProbe(await run(MEMORY_PROBE_COMMAND))
  if (!probe.kept) return { programs: false, script: 'run' }
  await resumeRunner(run, workspaceId)
  return {
    programs: true,
    script:
      probe.scriptRunning && probe.digest === scriptDigest ? 'keep' : 'run',
  }
}
