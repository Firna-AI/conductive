import type { TurnStopRequested } from '../generated/TurnStopRequested'
import type { TranscriptBatch } from './transcript-batch'

/** Sets an own key of a record of the fold, also a key such as `__proto__`. */
function setOwn<T>(target: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  })
}

/**
 * Applies a Stop request of a turn, and says whether the transcript
 * changed. The first request names who stopped the turn. Each request adds
 * the pending wake-ups that it cancelled, once each: a second Stop of the
 * same turn cancels only a wake-up that the turn set after the first one
 * (wake-up decision 6 B).
 */
export function foldStopRequest(
  fold: TranscriptBatch,
  event: TurnStopRequested,
): boolean {
  const { turnId } = event
  let changed = false
  if (!Object.hasOwn(fold.stopRequests, turnId)) {
    changed = true
    setOwn(
      fold.stopRequests,
      turnId,
      'requestedBySession' in event
        ? event.requestedBySession
        : event.requestedById,
    )
  }
  const known = Object.hasOwn(fold.cancelledWakeUps, turnId)
    ? fold.cancelledWakeUps[turnId]
    : []
  const added = new Set(event.cancelledWakeUpIds ?? [])
  for (const id of known) added.delete(id)
  if (added.size > 0) {
    changed = true
    setOwn(fold.cancelledWakeUps, turnId, [...known, ...added])
  }
  return changed
}
