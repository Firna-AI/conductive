import type { Session } from '../../src/shared/generated/Session'
import {
  turnMessageCommands,
  type PendingCommand,
  type PendingMessageCommand,
} from './pending-command'
import type { ChatTransaction } from './store'
import { TurnCompletion } from './turn-completion'
import type { StoredTurn } from './types'

/** Stop cancels pending wake dispatch while its recorded notice stays in history. */
export async function invalidateSessionWatches(
  transaction: ChatTransaction,
  session: Session,
  nonce: string,
  stoppedTurnId?: string,
): Promise<void> {
  await transaction.watches.invalidate(session.id, nonce)
  const pending = await transaction.pending()
  for (const command of pending) {
    if (
      command.sessionId !== session.id ||
      !('messageId' in command) ||
      command.sessionWatchId === undefined
    )
      continue
    await transaction.removeCommand(command.commandId)
    const receipt = await transaction.watches.receipt(command.sessionWatchId)
    if (receipt?.state === 'accepted')
      await transaction.watches.saveReceipt({
        ...receipt,
        resume: 'cancelled',
      })
    if (command.turnId === stoppedTurnId) continue
    const turn = await transaction.turn(command.turnId)
    if (turn?.state === 'queued')
      await removeQueuedWatch(transaction, session, turn, command, pending)
  }
}

async function removeQueuedWatch(
  view: ChatTransaction,
  session: Session,
  turn: StoredTurn,
  command: PendingMessageCommand,
  pending: readonly PendingCommand[],
): Promise<void> {
  const wasFirst = turn.messageIds[0] === command.messageId
  turn.messageIds = turn.messageIds.filter((id) => id !== command.messageId)
  const firstId = turn.messageIds[0]
  if (firstId === undefined) {
    await new TurnCompletion(view, session).finish(turn, {
      state: 'stopped',
      emptyQueuedTurn: {},
    })
    return
  }
  if (wasFirst) {
    const next = turnMessageCommands(pending, turn).get(firstId)
    const message = await view.message(firstId)
    if (next && message) {
      await view.promoteCommand(next)
      turn.senderId = message.sender.id
    }
  }
  await view.saveTurn(turn)
}
