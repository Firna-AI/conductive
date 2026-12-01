import type { WakeUpFailure } from '../../src/shared/generated/WakeUpFailure'
import type { AppEnv } from '../env'
import type { ChatOperation } from './operation'
import type { WakeUpResume } from './session-wake-up-records'
import type { ChatTransaction } from './store'
import { TurnLifecycle } from './turn-lifecycle'
import type { StoredTurn } from './types'
import { admitWake } from './wake-admission'

export async function authorizeWakeUpResume(
  operation: ChatOperation,
  receipt: WakeUpResume,
  turn: StoredTurn,
  env: AppEnv,
  generation?: number,
): Promise<boolean> {
  const admission = await admitWake(operation, receipt, env, {
    retryTurn: turn,
    scheduled: true,
  })
  if (admission.kind === 'admitted') return true
  if (
    admission.kind !== 'session-unavailable' &&
    admission.kind !== 'session-closing'
  ) {
    const message = await operation.read((view) =>
      view.message(receipt.messageId),
    )
    if (message?.state === 'queued' || turn.state === 'queued')
      await endUndeliveredWakeUp(operation, receipt, admission, generation)
  }
  return false
}

export async function endUndeliveredWakeUp(
  operation: ChatOperation,
  receipt: WakeUpResume,
  reason: WakeUpFailure,
  generation?: number,
): Promise<void> {
  const { messageId, sessionId } = receipt
  await operation.change(async (view) => {
    await view.wakeUps.assertActive(generation)
    const command = (await view.pending()).find(
      (item) => 'messageId' in item && item.messageId === messageId,
    )
    if (!command || !('turnId' in command)) return
    const delivered = await view.commandDelivered(command.commandId)
    await view.removeCommand(command.commandId)
    const receivingTurn = await view.turn(command.turnId)
    if (receivingTurn) {
      if (command.type === 'turn') {
        receivingTurn.refusedWakeUp = true
        // A reconnect can replay the start and end with the original ID.
        if (receivingTurn.state === 'queued')
          receivingTurn.messageIds = receivingTurn.messageIds.filter(
            (id) => id !== messageId,
          )
        await view.saveTurn(receivingTurn)
        const session = await view.session(sessionId)
        if (session)
          await new TurnLifecycle(view, session).stop(
            receivingTurn.id,
            crypto.randomUUID(),
          )
      } else if (!delivered) {
        receivingTurn.messageIds = receivingTurn.messageIds.filter(
          (id) => id !== messageId,
        )
        await view.saveTurn(receivingTurn)
      }
    }

    await view.wakeUps.endDelivery(receipt)
    await view.emit({
      type: 'session.wake-up-ended',
      sessionId,
      at:
        receipt.at ??
        (await retainedWakeUpTime(view, receipt)) ??
        (await view.message(messageId))?.createdAt ??
        view.now,
      wakeUpId: receipt.id,
      outcome: { kind: 'could-not-start', reason },
    })
  })
}

async function retainedWakeUpTime(
  view: ChatTransaction,
  receipt: WakeUpResume,
) {
  let after = 0
  for (;;) {
    const page = await view.history(after, view.eventNumber, {
      sessionId: receipt.sessionId,
    })
    for (const { event } of page.events)
      if (
        event.type === 'session.wake-up-scheduled' &&
        event.wakeUp.id === receipt.id
      )
        return event.wakeUp.at
    if (!page.hasMore) return undefined
    after = page.nextAfterEventNumber
  }
}
