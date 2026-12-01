import type { AgentChatEvent } from '../../src/shared/generated/AgentChatEvent'
import {
  isScheduledWakeUp,
  type PendingMessageCommand,
} from './pending-command'
import type { FiredWakeUpDelivery } from './session-wake-up-records'
import type { ChatTransaction } from './store'
import type { StoredTurn } from './types'
import type { WorkspaceEvent } from './workspace-events'

export function isWakeUpAnswer(
  event: WorkspaceEvent,
): event is Extract<
  AgentChatEvent,
  { type: 'assistant.completed' | 'turn.completed' }
> {
  return (
    event.type === 'assistant.completed' ||
    (event.type === 'turn.completed' && event.state === 'finished')
  )
}

export async function unansweredWakeUps(
  view: ChatTransaction,
  turn: StoredTurn,
  commands: ReadonlyMap<string, PendingMessageCommand>,
  keep: 'all' | 'joined',
): Promise<Map<string, FiredWakeUpDelivery | undefined>> {
  const ids = keep === 'joined' ? turn.messageIds.slice(1) : turn.messageIds
  const fired = await view.wakeUps.firedForMessages(ids)
  const waiting = new Map<string, FiredWakeUpDelivery | undefined>()
  const older = new Map<string, FiredWakeUpDelivery>()
  for (const id of ids) {
    const wake = fired.get(id)
    const command = commands.get(id)
    if (wake?.answered === true) continue
    if (wake || (command && isScheduledWakeUp(command))) waiting.set(id, wake)
    if (wake && wake.answered === undefined) older.set(id, wake)
  }
  let after = 0
  while (older.size) {
    const page = await view.history(after, view.eventNumber, {
      sessionId: turn.sessionId,
    })
    for (const { event } of page.events) {
      if (!isWakeUpAnswer(event)) continue
      for (const id of event.userMessageIds) {
        const wake = older.get(id)
        if (!wake) continue
        await view.wakeUps.answer(wake)
        older.delete(id)
        waiting.delete(id)
      }
    }
    if (!page.hasMore) break
    after = page.nextAfterEventNumber
  }
  return waiting
}
