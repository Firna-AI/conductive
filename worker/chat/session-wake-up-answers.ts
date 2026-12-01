import type { AgentChatEvent } from '../../src/shared/generated/AgentChatEvent'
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
  keep: 'all' | 'joined',
): Promise<Map<string, FiredWakeUpDelivery>> {
  const ids = keep === 'joined' ? turn.messageIds.slice(1) : turn.messageIds
  const fired = await view.wakeUps.firedForMessages(ids)
  for (const [id, wake] of fired) if (wake.answered) fired.delete(id)
  return fired
}
