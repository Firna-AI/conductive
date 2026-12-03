import { unavailableLoginMessage } from './session-login'
import type { ChatStore } from './store'
import { canFailTurnBeforeStart } from './turn-completion'
import { TurnLifecycle } from './turn-lifecycle'
import type { ChatDependencies } from './types'
import type { PendingCommand } from './pending-command'
import type { WorkspaceEventEnvelope } from './workspace-events'

/**
 * Fail a queued turn or an unconfirmed resend when its login cannot run.
 * Immediate mode also ends a turn the runner already started.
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
      if (
        !turn ||
        (completion !== 'immediate' &&
          !(await canFailTurnBeforeStart(transaction, turn, command.commandId)))
      )
        return
      const session = await transaction.session(turn.sessionId)
      if (!session || session.activeTurnId !== turn.id) return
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
        'immediate',
      )
    },
    publish,
  )
}
