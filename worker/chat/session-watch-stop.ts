import type { Session } from '../../src/shared/generated/Session'
import type { ChatTransaction } from './store'

/** Stop clears the waiting list and cancels pending wake dispatch. */
export async function invalidateSessionWatches(
  transaction: ChatTransaction,
  session: Session,
  nonce: string,
): Promise<void> {
  const sessionId = session.id
  await transaction.watches.invalidate(sessionId, nonce)
  if (session.waitingWatches?.length) {
    delete session.waitingWatches
    await transaction.saveSession(session)
    await transaction.emit({ type: 'session.updated', session })
  }
  for (const command of await transaction.pending()) {
    if (
      command.sessionId === sessionId &&
      'sessionWatchId' in command &&
      command.sessionWatchId !== undefined
    ) {
      await transaction.removeCommand(command.commandId)
      const receipt = await transaction.watches.receipt(command.sessionWatchId)
      if (receipt?.state === 'accepted')
        await transaction.watches.saveReceipt({
          ...receipt,
          resume: 'cancelled',
        })
    }
  }
}
