import type { Session } from '../../src/shared/generated/Session'
import { isScheduledWakeUp, turnMessageCommands } from './pending-command'
import type { ChatTransaction } from './store'
import { TurnCompletion } from './turn-completion'
import type { StoredTurn } from './types'

/** Remove an answered wake-up from the turn that would have run it again. */
export async function removeReplayedWakeUp(
  view: ChatTransaction,
  session: Session,
  previous: StoredTurn,
  messageId: string,
): Promise<void> {
  const replacementId = await view.messageTurn(messageId)
  if (!replacementId || replacementId === previous.id) return
  const replacement = await view.turn(replacementId)
  if (replacement?.state !== 'queued') return
  const commands = turnMessageCommands(await view.pending(), replacement)
  const command = commands.get(messageId)
  if (!command || !isScheduledWakeUp(command)) return

  await view.removeCommand(command.commandId)
  await view.saveMessageTurn(messageId, previous.id)
  replacement.messageIds = replacement.messageIds.filter(
    (id) => id !== messageId,
  )
  const firstId = replacement.messageIds[0]
  if (firstId === undefined) {
    await new TurnCompletion(view, session).finish(replacement, {
      state: 'stopped',
      emptyQueuedTurn: { previousTurnId: previous.id },
    })
  } else {
    if (command.type === 'turn') {
      const next = commands.get(firstId)
      const message = await view.message(firstId)
      if (next && message) {
        await view.promoteCommand(next)
        replacement.senderId = message.sender.id
      }
    }
    await view.saveTurn(replacement)
  }
}
