import type { Session } from '../generated/Session'
import type { SessionWatchWaiting } from '../generated/SessionWatchWaiting'

type Watch = SessionWatchWaiting

/** The check of each field of a watch that waits. */
const fieldChecks: {
  readonly [Field in keyof Watch]-?: (left: Watch, right: Watch) => boolean
} = {
  watchId: (left, right) => left.watchId === right.watchId,
  watchedWorkspaceId: (left, right) =>
    left.watchedWorkspaceId === right.watchedWorkspaceId,
  watchedSession: (left, right) =>
    left.watchedSession.id === right.watchedSession.id &&
    left.watchedSession.link === right.watchedSession.link,
  watchedTurnId: (left, right) => left.watchedTurnId === right.watchedTurnId,
  createdAt: (left, right) => left.createdAt === right.createdAt,
}

function sameWatch(left: Watch, right: Watch): boolean {
  return Object.values(fieldChecks).every((same) => same(left, right))
}

/**
 * The watches that wait after the record `session` of the session: the list
 * of the record, and none when the record has no list. It gives `current`
 * again when the record lists the same watches, so a record that changes no
 * watch changes no transcript.
 */
export function watchesOf(
  current: readonly Watch[],
  session: Pick<Session, 'waitingWatches'>,
): readonly Watch[] {
  const listed = session.waitingWatches ?? []
  const same =
    listed.length === current.length &&
    listed.every((watch, index) => sameWatch(watch, current[index]))
  return same ? current : listed
}

/** The watches that still wait after the wake of the watch `watchId`. */
export function withoutWatch(
  current: readonly Watch[],
  watchId: string,
): readonly Watch[] {
  return current.some((watch) => watch.watchId === watchId)
    ? current.filter((watch) => watch.watchId !== watchId)
    : current
}
