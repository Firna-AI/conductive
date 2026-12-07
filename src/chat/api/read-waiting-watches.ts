import type { SessionWatchWaiting } from '../../shared/generated/SessionWatchWaiting'
import { isRecord } from './json'

/** One watch that waits, or null when the entry is not readable. */
function readWatch(value: unknown): SessionWatchWaiting | null {
  if (!isRecord(value) || !isRecord(value.watchedSession)) return null
  const { watchId, watchedWorkspaceId, watchedTurnId, createdAt } = value
  const { id, link } = value.watchedSession
  if (
    typeof watchId !== 'string' ||
    typeof watchedWorkspaceId !== 'string' ||
    typeof id !== 'string' ||
    typeof link !== 'string' ||
    typeof watchedTurnId !== 'string' ||
    typeof createdAt !== 'number' ||
    !Number.isFinite(createdAt)
  )
    return null
  return {
    watchId,
    watchedWorkspaceId,
    watchedSession: { id, link },
    watchedTurnId,
    createdAt,
  }
}

/**
 * The watches of a session that wait, from the record of the session, in
 * the order in which the agent set them. The chat shows a line for each,
 * as [The waiting line](../../../docs/protocol/session-watch-lines.md#the-waiting-line)
 * says. A record without the list, such as an older record or one with no
 * watch that waits, has none. The lines only help the member, so a list
 * that is not readable reads as none, and an entry that is not readable is
 * left out: the session stays readable.
 */
export function readWaitingWatches(
  value: unknown,
): readonly SessionWatchWaiting[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry: unknown) => readWatch(entry) ?? [])
}
