import type { DurableLifecycleState, LifecycleHooks } from './durable-types'
import { reconciledLifecycle } from './durable-reconciliation'
import { isFailedRestart } from './durable-restart'

export async function applyLifecycleTurn(
  state: DurableLifecycleState,
  change: { sessionId: string; running: boolean },
  hooks: LifecycleHooks,
  now: () => number,
): Promise<DurableLifecycleState> {
  const remote = await hooks.extendDeadline()
  if (state.state === 'stopped' || state.state === 'archived') return state
  if (remote) return reconciledLifecycle(state, remote, now())
  if (state.automaticRestartAt !== undefined && isFailedRestart(state))
    return state
  const sessions = new Set(state.runningSessions)
  if (change.running) sessions.add(change.sessionId)
  else sessions.delete(change.sessionId)
  const lastTurnEndedAt = await hooks.lastTurnEndedAt?.(state.workspaceId)
  // A restart of the software shows Starting until the new runner is ready,
  // and a start, also the one after Restart, until it is prepared.
  const starting =
    state.softwareRestartAt !== undefined ||
    (state.state === 'starting' &&
      state.start !== null &&
      !state.startupPrepared)
  return {
    ...state,
    runningSessions: [...sessions],
    state: starting ? 'starting' : sessions.size ? 'working' : 'ready',
    lastActivityAt: Math.max(state.lastActivityAt, lastTurnEndedAt ?? 0),
  }
}

export async function recoverLifecycleTurns(
  state: DurableLifecycleState,
  hooks: LifecycleHooks,
): Promise<DurableLifecycleState> {
  if (['stopped', 'error', 'archived'].includes(state.state)) return state
  const recovery = await hooks.recoverTurns?.(state.workspaceId)
  if (!recovery) return state
  return {
    ...state,
    runningSessions: recovery.runningSessions,
    lastActivityAt: Math.max(
      state.lastActivityAt,
      recovery.lastTurnEndedAt ?? 0,
    ),
    state:
      state.state === 'starting'
        ? 'starting'
        : recovery.runningSessions.length
          ? 'working'
          : ['input', 'unread'].includes(state.state)
            ? state.state
            : 'ready',
  }
}
