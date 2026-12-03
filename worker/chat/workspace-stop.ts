import { turnHasUnconfirmedStart } from './capability-start-evidence'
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
      await keepUnconfirmedTurn(transaction, turn)
      continue
    }
    await new TurnCompletion(transaction, session).stopped(
      turn,
      options.keepQueued,
    )
  }
}

/**
 * Keep a running turn with its pending messages for the next ready runner.
 * Turn completion uses this mark to preserve queued later messages.
 */
async function keepUnconfirmedTurn(
  transaction: ChatTransaction,
  turn: StoredTurn,
): Promise<void> {
  turn.restartKept = true
  await transaction.saveTurn(turn)
}
