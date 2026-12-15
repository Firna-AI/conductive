import { expect } from 'vitest'

import { requireFeatureResult } from '../features/result'
import { orgProviderForAccount } from '../sandbox/client'
import type { backendFixture } from './backend-test-support'
import { restartWorkspaceComputer } from './computer-restart'
import { startRetryFixture } from './retry-test-support'
import {
  refreshAfterRestart,
  RESTART_COMMAND,
  runSoftwareRestart,
  UPDATE_CHECK_COMMAND,
  type RestartStep,
} from './software-restart'
import { advanceToRunner } from './start-resume-test-support'

/** A created workspace whose runner is ready, as after a normal start. */
export async function readyWorkspace(
  fixture: Awaited<ReturnType<typeof backendFixture>>,
) {
  const start = await startRetryFixture(fixture)
  await advanceToRunner(start)
  const job = await start.job()
  if (!job) throw new Error('The start job is missing.')
  const actor = fixture.actors.get(job.workspaceId)
  if (!actor) throw new Error('The workspace actor is missing.')
  await actor.endpoint().reportRunnerLifecycle({ type: 'runner.ready' })
  await start.tick(fixture.runtime.dependencies.now())
  expect(await start.wait()).toEqual({ ok: true })
  expect((await start.endpoint.readLifecycle())?.state).toBe('ready')
  const workspaceId = job.workspaceId
  const orgId = fixture.org.id
  const step = async (value: RestartStep) => {
    requireFeatureResult(
      await actor.native.api.lifecycleRpc.softwareRestart(workspaceId, value),
    )
  }
  /** Restart in the header: a cold stop and start of the cloud computer. */
  const restart = (userId = fixture.user.id) =>
    restartWorkspaceComputer({
      runtime: fixture.runtime,
      orgId,
      workspaceId,
      userId,
      step,
    })
  /**
   * A restart of only the app's software, as the automatic restart and the
   * Restart of the earlier Worker do. The workspace object still serves the
   * steps of that Restart while a deploy runs.
   */
  const softwareRestart = async () => {
    const provider = await orgProviderForAccount(
      fixture.runtime.env,
      fixture.user.id,
      orgId,
      fixture.runtime.dependencies.fetch,
      job.providerAccount,
    )
    await step('begin')
    let result: Awaited<ReturnType<typeof runSoftwareRestart>>
    try {
      result = await runSoftwareRestart((command) =>
        provider.runCommand('bx_1', command),
      )
    } catch (error) {
      await step('fail')
      throw error
    }
    await refreshAfterRestart(
      {
        orgId,
        workspaceId,
        sandboxId: 'bx_1',
        providerAccount: job.providerAccount,
        state: 'ready',
      },
      (terminal) => step({ terminal }),
    )
    return result
  }
  const lifecycle = () => start.endpoint.readLifecycle()
  const commands = () =>
    fixture.boat.commands.filter(
      (command) =>
        command === UPDATE_CHECK_COMMAND || command === RESTART_COMMAND,
    )
  return {
    fixture,
    actor,
    start,
    workspaceId,
    restart,
    softwareRestart,
    lifecycle,
    commands,
  }
}
