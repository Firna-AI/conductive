import type { ChatRecords } from './chat-records'
import type { PendingCommand } from './pending-command'
import { startedEvidence } from './turn-context'
import type { StoredTurn } from './types'

export async function sessionHasDispatch(
  records: ChatRecords,
  sessionId: string,
): Promise<boolean> {
  for (const turn of await records.turns())
    if (
      turn.sessionId === sessionId &&
      (await startedEvidence(records, turn)) === true
    )
      return true
  return false
}

/** The Worker removes the pending `turn` command at `turn.started` or turn end. */
export function turnHasUnconfirmedStart(
  turn: StoredTurn | undefined,
  command: PendingCommand,
): boolean {
  return (
    command.type === 'turn' &&
    turn !== undefined &&
    command.turnId === turn.id &&
    (turn.state === 'queued' ||
      turn.state === 'running' ||
      turn.state === 'stopping')
  )
}

export async function turnHasRunnerStart(
  records: ChatRecords,
  turn: StoredTurn,
): Promise<boolean> {
  if (turn.state !== 'running') return false
  if (
    (await records.pending()).some((command) =>
      turnHasUnconfirmedStart(turn, command),
    )
  )
    return false
  for (const id of turn.messageIds) {
    const message = await records.message(id)
    if (message?.sessionId === turn.sessionId && message.state === 'sent')
      return true
  }
  return false
}
