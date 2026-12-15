import type { WorkspacePlatform } from './workspace-platform'
import type { AppEnv, AppDependencies } from '../env'
import { readWorkspaceAccessStop, requireActiveOrg } from '../data/user-access'
import { DurableLifecycle } from './durable'
import type { TurnScopes } from './turns'
import type { WorkspaceEventJournal } from './durable-journal'
import { readWorkspace } from './workspace-data'
import { WorkspaceStateProjection } from './workspace-state-projection'
import { isFailedRestart } from './durable-restart'
import { hasRetentionAttempt, isConfirmedStopped } from './confirmed-stop'
import { clearRetention } from './retention-data'
import {
  extendWorkspaceDeadline,
  stopWorkspaceSandbox,
  reconcileWorkspaceSandbox,
  checkWorkspaceRestore,
  workspaceActionContext,
} from './workspace-actions'
import { keepWorkspaceDisk } from './disk-retention'
import { IdleStopTime } from './idle-stop'
import { startHeldAfterStop } from './start-after-stop'
import { keepsSandboxMemory } from './memory-data'
import {
  taskWorkspaceStorage,
  workspaceTaskAlarms,
} from './workspace-task-alarms'

export function createWorkspaceLifecycle(
  ctx: WorkspacePlatform,
  env: AppEnv,
  dependencies: AppDependencies,
  turns: TurnScopes,
  journal: WorkspaceEventJournal,
) {
  const storage = taskWorkspaceStorage(ctx.storage, 'lifecycle')
  const alarms = workspaceTaskAlarms(ctx.storage)
  const idleStop = new IdleStopTime(env.DB, dependencies.now)
  const lifecycle: DurableLifecycle = new DurableLifecycle(
    {
      get: (key) => ctx.storage.get('lifecycle', key),
      put: (key, state) => ctx.storage.put('lifecycle', key, state),
      delete: (key) => ctx.storage.delete(key),
      setAlarm: (at) => storage.setAlarm(at),
      deleteAlarm: () => storage.deleteAlarm(),
      changedAlarm: (at, keepEarlier = true) =>
        alarms.set('lifecycle:changed', at, keepEarlier),
    },
    dependencies.now,
    {
      idleMs: () => idleStop.ms(),
      changed: async (state, publish) => {
        if (isConfirmedStopped(state) && !hasRetentionAttempt(state))
          await clearRetention(env.DB, state.workspaceId)
        const projected = await projection.changed(publish)
        if (state.state === 'stopped' || state.state === 'error') {
          const restartFailed = isFailedRestart(state)
          await ctx.stopped?.(
            state.workspaceId,
            state.automaticRestartAt !== undefined && restartFailed,
            restartFailed,
            state.state === 'stopped' &&
              (await keepsSandboxMemory(env.DB, state.workspaceId)),
          )
        }
        return projected
      },
      stop: async (mode) => {
        const context = await workspaceActionContext(
          env,
          dependencies,
          lifecycle,
        )
        const result = await stopWorkspaceSandbox(
          context,
          mode,
          async (memory) => ctx.stopping?.(context.workspaceId, memory),
        )
        if (result !== 'pending') await turns.clear()
        return result
      },
      keepalive: async (deadlineAt, command, confirmedStopped) => {
        return keepWorkspaceDisk(
          await workspaceActionContext(env, dependencies, lifecycle),
          deadlineAt,
          command,
          confirmedStopped,
        )
      },
      extendDeadline: async (request) => {
        const state = await lifecycle.read()
        if (!state) return undefined
        await requireActiveOrg(env.DB, state.orgId)
        if (request?.kind === 'check') return undefined
        if (
          (await readWorkspaceAccessStop(env.DB, state.workspaceId))
            ?.ownerSuspended
        )
          return undefined
        if (
          state.state === 'stopped' ||
          state.state === 'archived' ||
          state.startStop !== undefined
        )
          return undefined
        if (request?.kind === 'input') return request.extend()
        const result = await extendWorkspaceDeadline({
          env,
          dependencies,
          orgId: state.orgId,
          workspaceId: state.workspaceId,
        })
        if (result) await turns.clear()
        return result
      },
      reconcile: async () => {
        const state = await lifecycle.read()
        if (!state) return undefined
        const row = await readWorkspace(env.DB, state.orgId, state.workspaceId)
        if (!row.sandboxId) return undefined
        const result = await reconcileWorkspaceSandbox(
          await workspaceActionContext(env, dependencies, lifecycle),
        )
        if (result) await turns.clear()
        return result
      },
      checkRestore: async () => {
        const result = await checkWorkspaceRestore(
          await workspaceActionContext(env, dependencies, lifecycle),
        )
        if (result === 'stopped' || result === 'error') await turns.clear()
        return result
      },
      startPending: async () =>
        Boolean(await ctx.storage.get('job', 'lifecycle:start-job')),
      startHeld: () => startHeldAfterStop(ctx.storage, dependencies.now()),
      lastTurnEndedAt: async (id) =>
        (await ctx.readChatRecovery?.(id))?.lastTurnEndedAt ?? null,
      recoverTurns: async (id) => {
        const recovery = await ctx.readChatRecovery?.(id)
        if (!recovery) return undefined
        await turns.clear()
        for (const turn of recovery.runningTurns) await turns.register(turn)
        ctx.chatRecovered?.()
        return {
          runningSessions: [
            ...new Set(recovery.runningTurns.map((turn) => turn.sessionId)),
          ],
          lastTurnEndedAt: recovery.lastTurnEndedAt,
        }
      },
    },
  )
  const projection = new WorkspaceStateProjection({
    env,
    dependencies,
    journal,
    records: ctx.startRecords,
    readLifecycle: () => lifecycle.read(),
    deviceWaiting: async (id) => (await ctx.deviceWaiting?.(id)) ?? false,
    latestTitle: async (id) =>
      (await ctx.readChatRecovery?.(id))?.title ?? null,
  })
  return { lifecycle, projection }
}
