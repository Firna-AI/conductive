import { publishBuild } from './build-admission-data'
import type { SandboxProvider } from '../sandbox/provider'
import { requireActiveOrg, requireActiveUser } from '../data/user-access'
import { assignBuildSnapshot, readBuildJob, type BuildJob } from './build-data'
import { allocateImageBuild } from './image-allocation'
import { advanceBuildCommand, cleanupBuild } from './build-execution'
import { beginBuildAllocation, completeBuildPhase } from './build-phase-data'
import { SNAPSHOT_DONE_LOG } from './build-command-data'
import { clearImageCommands } from './command-intents'
import type { ImageRuntime } from './image-builds'
import { SourceCommandPort } from './image-sources/source-commands'
import { providerState } from './provider-state'
import { buildSnapshotIntent, createResource } from './resource-intents'
import {
  capturedRepositoryLocations,
  readRepositoryLocations,
} from './repository-locations'
import { readRepositories } from './settings-data'
import { IMAGE_BUILD_TIME_LIMIT_MS, JobTimeLimit } from './job-time-limit'
import { measureImageStorage, saveImageStorage } from './image-storage'
import { configuredProviderAccount } from '../sandbox/accounts'

export async function advanceBuildStep(
  runtime: ImageRuntime,
  provider: SandboxProvider,
  job: BuildJob,
): Promise<boolean> {
  const { env, dependencies } = runtime
  const { buildId, orgId } = job
  const recoveringAllocation = job.phase === 'allocating' && !job.sandboxId
  if (!recoveringAllocation) await requireActiveOrg(env.DB, orgId)
  if (job.phase === 'create') {
    await beginBuildAllocation(env.DB, buildId, dependencies.now())
    job = { ...job, phase: 'allocating' }
  }
  if (job.phase === 'allocating') {
    if (!recoveringAllocation && job.startedByUserId)
      await requireActiveUser(env.DB, job.startedByUserId)
    await allocateImageBuild(
      env.DB,
      provider,
      job,
      recoveringAllocation,
      dependencies.now,
    )
    return false
  }
  if (!job.sandboxId) throw new Error('Missing build sandbox')
  // Publish writes the saved image to D1, then cleanup deletes the machine.
  if (job.phase !== 'publish') {
    const machine = await provider.get(job.sandboxId)
    const status = providerState(machine.state)
    // The snapshot name marks the start of a save, which can stop the machine.
    if (
      status === 'error' ||
      (status === 'stopped' && job.snapshotName === null)
    )
      throw new Error('Image sandbox did not start')
    if (status !== 'ready' && status !== 'stopped') return false
    // A long build receives the same safety deadline as other active work.
    if (status === 'ready') await provider.setAutoStop(job.sandboxId, 1_800)
  }
  if (
    dependencies.now() >=
    (job.executionStartedAt ?? job.startedAt) + IMAGE_BUILD_TIME_LIMIT_MS
  )
    throw new JobTimeLimit('build')
  if (job.phase === 'snapshot') {
    if (job.snapshotName === null) {
      await clearImageCommands(provider, job.sandboxId)
      const storage = await measureImageStorage(
        provider,
        job.sandboxId,
        configuredProviderAccount(env, job.providerAccount).kind,
      )
      if (storage) await saveImageStorage(env.DB, buildId, storage)
    }
    await requireActiveOrg(env.DB, orgId)
    const snapshot = await createResource(
      runtime.env.DB,
      provider,
      buildSnapshotIntent(env.DB, job, dependencies.now()),
    )
    await assignBuildSnapshot(
      env.DB,
      buildId,
      snapshot.name,
      job.providerAccount,
    )
    if (snapshot.status === 'failed') throw new Error('Image save failed')
    if (snapshot.status === 'ready')
      await completeBuildPhase(
        env.DB,
        buildId,
        'publish',
        dependencies.now(),
        SNAPSHOT_DONE_LOG,
      )
    return false
  }
  if (job.phase === 'publish') {
    await requireActiveOrg(env.DB, orgId)
    await publishBuild(env.DB, job, dependencies.now())
    job = await readBuildJob(env.DB, orgId, buildId)
    return await cleanupBuild(runtime, provider, job)
  }
  if (job.phase === 'sources') {
    await requireActiveOrg(env.DB, orgId)
    const prepared = await runtime.prepareSources({
      orgId,
      buildId,
      sandboxId: job.sandboxId,
      providerAccount: job.providerAccount,
      repositories: readRepositories(JSON.parse(job.repositoriesJson)),
      repositoryLocations: capturedRepositoryLocations(
        job.repositoryLocationsJson,
        readRepositories(JSON.parse(job.repositoriesJson)),
      ),
      previousRepositoryLocations:
        job.previousRepositoryLocationsJson === null
          ? undefined
          : readRepositoryLocations(
              JSON.parse(job.previousRepositoryLocationsJson),
            ),
      commands: new SourceCommandPort(provider, job.sandboxId),
    })
    if (prepared === false) return false
    await completeBuildPhase(env.DB, buildId, 'software', dependencies.now())
    return false
  }
  await requireActiveOrg(env.DB, orgId)
  return await advanceBuildCommand(runtime, provider, job)
}
