import type { TurnStopRequested } from '../../shared/generated/TurnStopRequested'
import type { TurnStopRequester } from '../../shared/generated/TurnStopRequester'
import { record, text } from './json'

function readStopRequester(source: Record<string, unknown>): TurnStopRequester {
  if (source.requestedBySession !== undefined) {
    const reference = record(source.requestedBySession)
    return {
      requestedBySession: {
        workspaceId: text(reference.workspaceId),
        sessionId: text(reference.sessionId),
      },
    }
  }
  return { requestedById: text(source.requestedById) }
}

const isText = (value: unknown): value is string => typeof value === 'string'

/**
 * The pending wake-ups that a Stop cancelled, as its event names them. A
 * Stop with no list, such as one from an older Worker, or with a list that
 * this tab cannot read, names none. So the event still gives who stopped
 * the turn.
 */
function readCancelledWakeUps(
  source: Record<string, unknown>,
): Pick<TurnStopRequested, 'cancelledWakeUpIds'> {
  const value: unknown = source.cancelledWakeUpIds
  if (!Array.isArray(value)) return {}
  const ids: readonly unknown[] = value
  return ids.length > 0 && ids.every(isText) ? { cancelledWakeUpIds: ids } : {}
}

/**
 * Reads a Stop request of the turn of `turn`: who asked for it, and the
 * pending wake-ups that it cancelled.
 */
export function readStopRequested(
  source: Record<string, unknown>,
  turn: { sessionId: string; turnId: string },
): TurnStopRequested {
  return {
    ...turn,
    type: 'turn.stop-requested',
    ...readStopRequester(source),
    ...readCancelledWakeUps(source),
  }
}
