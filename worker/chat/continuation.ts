import {
  isScheduledWakeUp,
  type PendingMessageCommand,
} from './pending-command'
import type { FiredWakeUpDelivery } from './session-wake-up-records'
import type { ChatTransaction } from './store'
import type { StoredTurn } from './types'

/** Move unanswered inputs in order, keeping scheduled wake-ups on the setter's turn. */
export async function continueUnanswered(
  transaction: ChatTransaction,
  previous: StoredTurn,
  commands: ReadonlyMap<string, PendingMessageCommand>,
  randomId: () => string,
  keep: {
    messages: 'unanswered' | 'queued' | 'none'
    scheduledWakeUps: ReadonlyMap<string, FiredWakeUpDelivery>
    waitForRunnerEnd?: string
  },
): Promise<string[]> {
  const turns: StoredTurn[] = []
  let next: StoredTurn | undefined
  let hasScheduledWake = false
  for (const id of previous.messageIds) {
    const command = commands.get(id)
    const scheduledWake = keep.scheduledWakeUps.get(id)
    if (
      !scheduledWake &&
      (!command || isScheduledWakeUp(command) || keep.messages === 'none')
    )
      continue
    const message = await transaction.message(id)
    if (
      !message ||
      (!scheduledWake &&
        keep.messages === 'queued' &&
        message.state !== 'queued')
    )
      continue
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
        ...(keep.waitForRunnerEnd
          ? { waitForRunnerEnd: keep.waitForRunnerEnd }
          : {}),
      }
      turns.push(next)
      hasScheduledWake = false
    }
    hasScheduledWake ||= scheduledWake !== undefined
    const type = next.messageIds.length === 0 ? 'turn' : 'message'
    next.messageIds.push(message.id)
    await transaction.saveMessageTurn(message.id, next.id)
    await transaction.saveCommand({
      ...command,
      ...(scheduledWake
        ? { wakeUp: true, scheduledWakeUpId: scheduledWake.delivery.id }
        : {}),
      sessionId: previous.sessionId,
      messageId: id,
      attachments: command?.attachments ?? [],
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
