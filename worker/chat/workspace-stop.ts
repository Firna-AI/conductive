import { turnHasUnconfirmedStart } from './capability-start-evidence'
import { continueUnanswered } from './continuation'
import type { ChatTransaction } from './store'
import { TurnCompletion } from './turn-completion'
import type { StoredTurn } from './types'

type StopDispatchedTurnsOptions =
  | { keepQueued?: () => string; keepUnconfirmed?: false }
  | { keepQueued: () => string; keepUnconfirmed: true }

export async function stopDispatchedTurns(
  transaction: ChatTransaction,
  options: StopDispatchedTurnsOptions = {},
): Promise<void> {
  const pending = options.keepUnconfirmed ? await transaction.pending() : []
  for (const session of await transaction.sessions()) {
    if (!session.activeTurnId) continue
    const turn = await transaction.turn(session.activeTurnId)
    if (!turn || (turn.state !== 'running' && turn.state !== 'stopping'))
      continue
    if (
      options.keepUnconfirmed &&
      turn.state === 'running' &&
      pending.some((command) => turnHasUnconfirmedStart(turn, command))
    ) {
      await keepUnconfirmedTurn(transaction, turn, options.keepQueued)
      continue
    }
    await new TurnCompletion(transaction, session).stopped(
      turn,
      options.keepQueued,
    )
  }
}

/**
 * Keeps a running turn whose start the runner never confirmed, so that the
 * Worker sends it again to the next ready runner. Its queued later
 * messages move to a following turn, so that a stopped end of the kept
 * turn from the restarted runner drops none of them.
 */
async function keepUnconfirmedTurn(
  transaction: ChatTransaction,
  turn: StoredTurn,
  randomId: () => string,
): Promise<void> {
  const following = await continueUnanswered(
    transaction,
    turn,
    randomId,
    'queued-later',
  )
  if (following) {
    const moved = new Set(following.messageIds)
    for (const command of await transaction.pending())
      if (
        command.type === 'message' &&
        command.turnId === turn.id &&
        moved.has(command.messageId)
      )
        await transaction.removeCommand(command.commandId)
    turn.messageIds = turn.messageIds.filter((id) => !moved.has(id))
  }
  turn.restartKept = true
  await transaction.saveTurn(turn)
}
