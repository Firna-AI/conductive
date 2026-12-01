import { unavailableLoginMessage } from './session-login'
import type { ChatStore } from './store'
import { TurnLifecycle } from './turn-lifecycle'
import type { ChatDependencies } from './types'
import { isScheduledWakeUp, type PendingCommand } from './pending-command'
import type { WorkspaceEventEnvelope } from './workspace-events'

/**
 * Fails the turn of a command whose login cannot run, with `reason` or the
 * cause of the missing login. The default completion waits for the runner
 * and fails only a queued turn. `immediate` also ends a running turn at
 * once, as a runner that cannot run the login kind needs.
 */
export async function failCommandLogin(
  store: ChatStore,
  dependencies: Pick<ChatDependencies, 'randomId' | 'readOrgName'>,
  publish: (events: readonly WorkspaceEventEnvelope[]) => void,
  workspaceId: string,
  command: Extract<PendingCommand, { messageId: string }>,
  reason?: string,
  completion: 'after-runner' | 'immediate' = 'after-runner',
): Promise<void> {
  await store.change(
    workspaceId,
    async (transaction) => {
      const turn = await transaction.turn(command.turnId)
      if (!turn || (completion !== 'immediate' && turn.state !== 'queued'))
        return
      const session = await transaction.session(turn.sessionId)
      if (!session || session.activeTurnId !== turn.id) return
      if (isScheduledWakeUp(command)) {
        await transaction.removeCommand(command.commandId)
        await transaction.wakeUps.endDeliveryForMessage(
          command.messageId,
          command.scheduledWakeUpId,
        )
      }
      await new TurnLifecycle(transaction, session).fail(
        turn.id,
        reason ??
          unavailableLoginMessage(
            session,
            session.login?.type === 'org'
              ? await dependencies.readOrgName(session.login.orgId)
              : null,
          ),
        dependencies.randomId,
        completion,
      )
    },
    publish,
  )
}
