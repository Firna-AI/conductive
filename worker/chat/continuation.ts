import { isScheduledWakeUp } from './pending-command'
import type { ChatTransaction } from './store'
import type { StoredTurn } from './types'

/** Move unanswered inputs in order, keeping scheduled wake-ups on the setter's turn. */
export async function continueUnanswered(
  transaction: ChatTransaction,
  previous: StoredTurn,
  randomId: () => string,
  messages: 'unanswered' | 'queued' = 'unanswered',
): Promise<string[]> {
  const turns: StoredTurn[] = []
  let next: StoredTurn | undefined
  let hasScheduledWake = false
  for (const command of await transaction.pending()) {
    if (
      (command.type !== 'turn' && command.type !== 'message') ||
      command.turnId !== previous.id
    )
      continue
    const message = await transaction.message(command.messageId)
    if (!message || (messages === 'queued' && message.state !== 'queued'))
      continue
    const scheduledWake = isScheduledWakeUp(command)
    const senderId = message.sender.id
    if (
      !next ||
      ((scheduledWake || hasScheduledWake) && next.senderId !== senderId)
    ) {
      next = {
        id: randomId(),
        sessionId: previous.sessionId,
        senderId,
        messageIds: [],
        state: 'queued',
        closeAfterStop: false,
        stopRequest: null,
      }
      turns.push(next)
      hasScheduledWake = false
    }
    hasScheduledWake ||= scheduledWake
    const type = next.messageIds.length === 0 ? 'turn' : 'message'
    next.messageIds.push(message.id)
    await transaction.saveMessageTurn(message.id, next.id)
    await transaction.saveCommand({
      ...command,
      commandId: randomId(),
      type,
      turnId: next.id,
    })
  }
  if (!next) return []
  const following = previous.nextTurnId ?? null
  for (const [index, turn] of turns.entries()) {
    turn.nextTurnId = turns[index + 1]?.id ?? following
    await transaction.saveTurn(turn)
  }
  if ((await transaction.newestTurn(previous.sessionId)) === previous.id)
    await transaction.saveNewestTurn(previous.sessionId, next.id)
  previous.nextTurnId = turns[0].id
  return turns.flatMap((turn) => turn.messageIds)
}
