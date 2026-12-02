import type { Session } from '../../src/shared/generated/Session'
import type { SessionWatchWaiting } from '../../src/shared/generated/SessionWatchWaiting'
import type { CallingWatchTurn } from './session-watch-records'
import type { ChatTransaction } from './store'

export type SessionWatchWaitingInput = SessionWatchWaiting & {
  caller: CallingWatchTurn
}

export async function addSessionWatchWaiting(
  view: ChatTransaction,
  { caller, ...waiting }: SessionWatchWaitingInput,
): Promise<void> {
  if (await view.watches.receipt(waiting.watchId)) return
  if ((await view.watches.stopNonce(caller.sessionId)) !== caller.stopNonce)
    return
  const session = await view.session(caller.sessionId)
  if (!session || session.closedAt !== null) return
  const watches = session.waitingWatches ?? []
  if (watches.some(({ watchId }) => watchId === waiting.watchId)) return
  await view.watches.assertActive()
  session.waitingWatches = [...watches, waiting].sort(
    (first, second) => first.createdAt - second.createdAt,
  )
  await view.saveSession(session)
  await view.emit({ type: 'session.updated', session })
}

export function removeSessionWatchWaiting(
  session: Session,
  watchId: string,
): boolean {
  const watches = session.waitingWatches
  if (!watches) return false
  const remaining = watches.filter((watch) => watch.watchId !== watchId)
  if (remaining.length === watches.length) return false
  if (remaining.length) session.waitingWatches = remaining
  else delete session.waitingWatches
  return true
}
