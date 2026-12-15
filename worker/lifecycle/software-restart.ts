import type { RestartWorkspaceResponse } from '../../src/shared/workspaces'
import type { CommandResult } from '../sandbox/provider'
import type { WorkspaceTarget } from '../previews/types'
import { terminalRestartCommand } from '../terminal/support'
import { HttpError } from '../http'
import { warnWorker } from '../warnings'
import { continueBusy } from './continue-admission'
import { pendingContinue, type ContinueOptions } from './continue-types'
import {
  pendingRepositoryChange,
  repositoryChangeBusy,
} from './repository-change-types'
import {
  computerRestartLifecycle,
  failedRestartLifecycle,
  restartingLifecycle,
} from './durable-restart'
import type { WorkspaceController } from './workspace-controller-types'

/**
 * The serial steps of a restart in the workspace object. `computer` begins
 * Restart of the whole cloud computer, and `fail` ends a Restart whose start
 * was not admitted. `begin` and `terminal` are the steps of the Restart of
 * the earlier Worker, which restarted only the app's software. They stay
 * for that Worker while a deploy runs.
 */
export type RestartStep =
  'computer' | 'begin' | 'fail' | { terminal: WorkspaceTarget }

/**
 * Download the newest release with the unit of the periodic check, so that
 * the two never run at once. The download goes on in the background after
 * the limit, and the restart applies only a complete download.
 */
export const UPDATE_CHECK_COMMAND =
  'sudo -n -- timeout 60 systemctl start conductive-update-check.service'

/**
 * Restart the runner under the lock of each start. Its pre-start step
 * applies a complete download, and that apply restarts the relay. The relay
 * restarts again here, so that a relay with no new release restarts too. A
 * sandbox without the relay unit still restarts its runner. Restart ttyd
 * after the apply, without restarting its separate shell server.
 */
export const RESTART_COMMAND = `set -eu
sudo -n -- flock /run/conductive/bootstrap-activate.lock systemctl restart conductive-runner.service
sudo -n -- systemctl restart conductive-preview-relay.service || echo 'conductive: the preview relay did not restart' >&2
${terminalRestartCommand()}`

function restartFailed(): HttpError {
  return new HttpError(
    502,
    'restart_failed',
    "The software didn't restart. Try again.",
  )
}

/** The serial step of the workspace object, inside its lifecycle queue. */
export async function changeRestart(
  workspace: {
    controller: Pick<WorkspaceController, 'changeLifecycle'>
    storage: ContinueOptions['storage']
  },
  workspaceId: string,
  step: Extract<RestartStep, string>,
  now: number,
): Promise<void> {
  const { controller } = workspace
  if (step === 'fail')
    return controller.changeLifecycle((state) =>
      failedRestartLifecycle(state, now),
    )
  if (await pendingContinue(workspace.storage)) throw continueBusy()
  if (await pendingRepositoryChange(workspace.storage))
    throw repositoryChangeBusy()
  await controller.changeLifecycle((state) =>
    step === 'computer'
      ? computerRestartLifecycle(state, workspaceId, now)
      : restartingLifecycle(state, workspaceId, now),
  )
}

async function commandSucceeded(
  run: (command: string) => Promise<CommandResult>,
  command: string,
): Promise<boolean> {
  try {
    const result = await run(command)
    return result.exitCode === 0 && !result.timedOut
  } catch {
    return false
  }
}

/** The newest release, downloaded before a restart. */
export function updateCheckSucceeded(
  run: (command: string) => Promise<CommandResult>,
): Promise<boolean> {
  return commandSucceeded(run, UPDATE_CHECK_COMMAND)
}

/** The automatic restart: the update check, then the restart of the software. */
export async function runSoftwareRestart(
  run: (command: string) => Promise<CommandResult>,
): Promise<RestartWorkspaceResponse> {
  const checked = await updateCheckSucceeded(run)
  if (!(await commandSucceeded(run, RESTART_COMMAND))) throw restartFailed()
  return { updateCheck: checked ? 'ok' : 'failed' }
}

export async function refreshAfterRestart(
  target: WorkspaceTarget,
  refresh: (target: WorkspaceTarget) => Promise<void>,
): Promise<void> {
  try {
    await refresh(target)
  } catch {
    warnWorker({ kind: 'terminal_restart_refresh_failed' })
  }
}
