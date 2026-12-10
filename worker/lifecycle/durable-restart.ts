import {
  restartableStates,
  restartCopy,
} from '../../src/ui/components/workspace/restartCopy'
import { HttpError } from '../http'
import type { DurableLifecycleState } from './durable-types'

/**
 * The runner must be ready again within this time after an automatic
 * restart begins. The start of a Restart must be admitted within it, and
 * that start then has the time limit of each start.
 */
export const SOFTWARE_RESTART_LIMIT_MS = 3 * 60 * 1_000

export function workspaceNotRunning(): HttpError {
  return new HttpError(
    409,
    'workspace_not_running',
    'The cloud computer is not running. Open the workspace and try again.',
  )
}

export function canRestartLifecycle(state: DurableLifecycleState): boolean {
  return restartableStates.has(state.state) && state.startStop === undefined
}

/**
 * Restart begins: the workspace shows Starting until the runner is ready
 * again, as `readyLifecycle` says, or until the time limit ends it.
 */
export function restartingLifecycle(
  state: DurableLifecycleState,
  workspaceId: string,
  now: number,
): DurableLifecycleState {
  if (state.workspaceId !== workspaceId)
    throw new HttpError(
      404,
      'workspace_not_found',
      'The workspace is not available.',
    )
  if (!canRestartLifecycle(state)) throw workspaceNotRunning()
  return {
    ...state,
    state: 'starting',
    softwareRestartAt: now,
    lastActivityAt: Math.max(state.lastActivityAt, now),
    error: null,
  }
}

/** The first step of the start after Restart, while every program ends. */
export const RESTART_STOP_STEP = {
  id: 'stop',
  label: 'Ending every program',
} as const

/**
 * Restart of the whole cloud computer begins. The workspace shows Starting
 * with the steps of a fresh start, while the sandbox downloads the newest
 * release. The start that follows, a resume with a cold stop first, takes
 * over this start record. Until then the time limit of `softwareRestartAt`
 * ends a restart whose request is lost. The record keeps the kind `resume`
 * and says `fresh`, because older apps accept only `create` and `resume`.
 */
export function computerRestartLifecycle(
  state: DurableLifecycleState,
  workspaceId: string,
  now: number,
): DurableLifecycleState {
  return {
    ...restartingLifecycle(state, workspaceId, now),
    start: {
      kind: 'resume',
      fresh: true,
      startedAt: now,
      steps: [
        {
          ...RESTART_STOP_STEP,
          state: 'running',
          startedAt: now,
          completedAt: null,
        },
      ],
    },
  }
}

/**
 * Whether a Restart or an automatic restart runs. Restart runs from the
 * confirmation until its start ends. After the admission of that start,
 * only its fresh start record still shows it.
 */
export function restartRuns(state: DurableLifecycleState): boolean {
  return (
    state.state === 'starting' &&
    (state.softwareRestartAt !== undefined || state.start?.fresh === true)
  )
}

/** Whether a Restart of the cloud computer waits for its start. */
export function awaitsComputerRestart(
  state: DurableLifecycleState | undefined,
): boolean {
  return (
    state?.state === 'starting' &&
    state.softwareRestartAt !== undefined &&
    state.automaticRestartAt === undefined &&
    state.start?.steps.some((step) => step.id === RESTART_STOP_STEP.id) === true
  )
}

/**
 * A failed restart leaves its cloud computer running, so that Try again can
 * use it. Unlike the other errors, it keeps the idle stop. The automatic
 * restart restarts only the app's software, so it keeps its own words.
 */
export function isFailedRestart(state: DurableLifecycleState): boolean {
  return state.state === 'error' && state.error?.code === 'restart_failed'
}

/** A restart that failed, or did not end in time, shows the error state. */
export function failedRestartLifecycle(
  state: DurableLifecycleState,
  now: number,
): DurableLifecycleState {
  if (state.softwareRestartAt === undefined || state.state !== 'starting')
    return state
  return {
    ...state,
    state: 'error',
    softwareRestartAt: undefined,
    automaticRestartSubmitted: undefined,
    start: state.start && {
      ...state.start,
      steps: state.start.steps.map((step) =>
        step.state === 'running'
          ? { ...step, state: 'failed', completedAt: now }
          : step,
      ),
    },
    error: {
      code: 'restart_failed',
      message:
        state.automaticRestartAt === undefined
          ? restartCopy.computerFailed
          : restartCopy.failed,
      log: null,
    },
  }
}

export function requiresFreshRunnerReady(
  state: DurableLifecycleState | undefined,
): boolean {
  return (
    state?.state === 'starting' &&
    state.automaticRestartSubmitted === true &&
    state.softwareRestartAt !== undefined &&
    state.automaticRestartAt === state.softwareRestartAt
  )
}

/** The time when the alarm ends a restart whose runner is not back. */
export function restartDeadline(state: DurableLifecycleState): number | null {
  return state.softwareRestartAt === undefined || state.state !== 'starting'
    ? null
    : state.softwareRestartAt + SOFTWARE_RESTART_LIMIT_MS
}

export function expiredRestartLifecycle(
  state: DurableLifecycleState,
  now: number,
): DurableLifecycleState {
  const deadline = restartDeadline(state)
  return deadline !== null && deadline <= now
    ? failedRestartLifecycle(state, now)
    : state
}
