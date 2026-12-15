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
  const sessionId = caller.sessionId
  if (await view.watches.receipt(waiting.watchId)) return
  const stopNonce = await view.watches.stopNonce(sessionId)
  if (stopNonce !== caller.stopNonce) return
  const existing = await view.watches.waitingRecord(sessionId, waiting.watchId)
  if (existing && existing.watch.createdAt <= waiting.createdAt) return
  const session = await view.session(sessionId)
  if (!session) return
  await view.watches.assertActive()
  await view.watches.saveWaiting(sessionId, {
    watch: waiting,
    stopNonce,
    order: existing?.order ?? view.eventNumber + 1,
  })
  await view.refreshSessionWaiting(session)
  await view.emit({ type: 'session.updated', session })
}
