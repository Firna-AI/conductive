import type { AppEnv } from '../env'
import { hash } from '../security/crypto'
import { configuredProviderAccount, keepsMemory } from '../sandbox/accounts'
import type { SandboxProvider, StopMode } from '../sandbox/provider'
import type { StartupRun } from './image-software'
import { keepsSandboxMemory, markSandboxMemory } from './memory-data'
import { resumeKeptMemory } from './memory-resume'
import { serializeSavedScript } from './saved-script'
import type { WorkspaceStartJob } from './start-types'

const RESUME_FILES = 'Resuming with your files as you left them'
const RESUME_PROGRAMS = 'Resuming with your files and programs as you left them'

/**
 * The machine step of a start: its ID and its words. A resume with memory
 * names the programs until the ready machine shows that they did not come
 * back. A lost memory then gets the words of each resume, and no notice
 * (instabox decision 13 A).
 */
export function machineStep(
  job: Pick<
    WorkspaceStartJob,
    'kind' | 'restart' | 'resumeMode' | 'keptMemory'
  >,
): { id: string; label: string } {
  if (job.kind === 'create')
    return { id: 'image', label: 'Starting from the newest image' }
  if (job.restart)
    return { id: 'disk', label: 'Starting fresh with your files' }
  return {
    id: 'disk',
    label:
      job.resumeMode === 'memory' && job.keptMemory?.programs !== false
        ? RESUME_PROGRAMS
        : RESUME_FILES,
  }
}

/**
 * Whether a resume keeps the memory of the last stop. A Restart, and each
 * revocation of the workspace token since the stop, make it boot cold
 * (instabox decisions 6 A and 10 A).
 */
export async function chooseResumeMode(
  db: D1Database,
  job: Pick<WorkspaceStartJob, 'kind' | 'restart' | 'workspaceId'>,
): Promise<StopMode> {
  if (job.kind !== 'resume' || job.restart) return 'cold'
  return (await keepsSandboxMemory(db, job.workspaceId)) ? 'memory' : 'cold'
}

function keepsProviderMemory(env: AppEnv, providerAccount: string): boolean {
  return keepsMemory(configuredProviderAccount(env, providerAccount).kind)
}

function scriptDigest(job: Pick<WorkspaceStartJob, 'startupScript'>) {
  return hash(serializeSavedScript(job.startupScript))
}

/**
 * The ready machine of a start. A resume with memory checks what came back
 * and makes the runner read its settings again. On a provider that keeps
 * memory, each later stop that the app does not make cold keeps it.
 */
export async function settleReadyMachine(input: {
  env: AppEnv
  now: number
  provider: Pick<SandboxProvider, 'runCommand'>
  sandboxId: string
  providerAccount: string
  job: WorkspaceStartJob
}): Promise<WorkspaceStartJob> {
  const { env, provider, sandboxId, job } = input
  let current = job
  if (job.resumeMode === 'memory' && job.keptMemory === undefined)
    current = {
      ...job,
      keptMemory: await resumeKeptMemory(
        (command) => provider.runCommand(sandboxId, command),
        job.workspaceId,
        await scriptDigest(job),
      ),
    }
  if (keepsProviderMemory(env, input.providerAccount))
    await markSandboxMemory(env.DB, job.workspaceId, input.now)
  return current
}

/** How the startup command of a start treats the script and the runner. */
export async function startupRun(
  env: AppEnv,
  providerAccount: string,
  job: Pick<WorkspaceStartJob, 'keptMemory' | 'startupScript'>,
): Promise<StartupRun> {
  const unit = keepsProviderMemory(env, providerAccount)
  return {
    unit,
    script: job.keptMemory?.script ?? 'run',
    runnerKept: job.keptMemory?.programs === true,
    digest: unit ? await scriptDigest(job) : '',
  }
}
