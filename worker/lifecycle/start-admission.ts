import type { AppDependencies, AppEnv } from '../env'
import { pinRetryCreation } from './retry-creation-data'
import { requireActiveStartUsers } from './start-access'
import { startDeadlineAt } from './start-provider-retry'
import { awaitsComputerRestart } from './durable-restart'
import type {
  StartJobStorage,
  WorkspaceStartIntent,
  WorkspaceStartJob,
} from './start-types'
import { readWorkspace } from './workspace-data'
import type { WorkspaceLifecycleEndpoint } from './workspace-runtime'

/** Admission commits in the caller's queue turn. */
export async function enqueueWorkspaceStart(
  env: AppEnv,
  dependencies: AppDependencies,
  endpoint: WorkspaceLifecycleEndpoint,
  storage: StartJobStorage,
  job: WorkspaceStartJob,
  intent: WorkspaceStartIntent,
): Promise<boolean> {
  const retry = intent.kind === 'retry-failed-create'
  const retained = intent.kind === 'resume-retained-create'
  // The start after Restart begins with the cold stop of its first phase.
  const restart = job.restart === 'stop'
  const completed = await storage.creationResult()
  if (
    job.kind === 'create' &&
    completed &&
    !retained &&
    (completed.ok || !retry)
  )
    return false
  if (await storage.job()) return false
  await requireActiveStartUsers(env.DB, job)
  const epoch = await storage.epoch()
  const state = await endpoint.readLifecycle()
  if (state?.startStop === 'pending') {
    // A start must not overlap the old stop. A resume and a Try again wait
    // for its end, as `WorkspaceStartCoordinator.startAfterStop` says.
    if ((job.kind === 'resume' && !restart) || retry)
      await storage.holdAfterStop(job, intent, epoch)
    return false
  }
  // Restart starts from the running state that its first step showed.
  if (restart && !awaitsComputerRestart(state)) return false
  if (retry && (!state || !['stopped', 'error'].includes(state.state)))
    return false
  if (
    retry &&
    (await readWorkspace(env.DB, job.orgId, job.workspaceId)).archivedAt !==
      null
  )
    return false
  if (
    job.kind === 'resume' &&
    !restart &&
    state?.state !== 'stopped' &&
    state?.state !== 'error'
  )
    return false
  if (job.kind === 'resume') await endpoint.finishDiskMaintenance()
  const prepared = retry ? await pinRetryCreation(env.DB, job) : job
  if (
    !(await storage.begin(
      {
        ...prepared,
        deadlineAt: startDeadlineAt(job, dependencies.now()),
      },
      epoch,
      intent,
    ))
  )
    return false
  // Restart keeps the start record that its first step showed.
  await endpoint.beginLifecycleStart(job.kind, restart)
  return true
}
