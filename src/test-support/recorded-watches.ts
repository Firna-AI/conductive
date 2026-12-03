/**
 * The watches of the recorded chats of `recorded-wakes.ts`: the sessions
 * that they watch, the notice of each wake, and the record of each watch
 * while it waits, with the session that set it.
 */

import type { SessionWatchEndState } from '../shared/generated/SessionWatchEndState'
import type { SessionWatchNotice } from '../shared/generated/SessionWatchNotice'
import type { SessionWatchWaiting } from '../shared/generated/SessionWatchWaiting'
import type { TurnEndReason } from '../shared/generated/TurnEndReason'
import { sessionLink } from '../shared/session-link'
import { FAKE_IDS, FAKE_ORIGIN, FAKE_TIME } from './fixtures/core'

/**
 * The recorded chats of the session while its watches wait, as the mockups
 * draw them at `app/chat/wakes/waiting`. Each is the chat of a wake before
 * its notice.
 */
export type RecordedWaitScenario =
  'wake-waiting' | 'wake-waiting-two' | 'wake-waiting-during-turn'

/** A session that a watch names, by its workspace and its own ID. */
interface WatchedSession {
  workspaceId: string
  sessionId: string
}

/** The second session of the workspace, which takes the handed-out work. */
export const debounce: WatchedSession = {
  workspaceId: FAKE_IDS.workspace,
  sessionId: 'debounce',
}

/** A session of another workspace, which a `Sent by:` line also names. */
export const otherSession: WatchedSession = {
  workspaceId: 'fix-cart-flake',
  sessionId: 'debounce',
}

/** The link of a watched session in the app of the fake. */
export const linkOf = (watched: WatchedSession) =>
  sessionLink(FAKE_ORIGIN, FAKE_IDS.org, watched.workspaceId, watched.sessionId)

/** The ID of the hidden message that carries the wake of a watch. */
export const wakeMessageId = (watchId: string) => `session-watch:${watchId}`

/**
 * The notice of a wake, as the Worker writes it. `turnId` is the turn that
 * first took its hidden message.
 */
export function wakeNotice(
  watchId: string,
  turnId: string,
  state: SessionWatchEndState,
  watched: WatchedSession = debounce,
  reason: TurnEndReason | null = null,
): SessionWatchNotice {
  return {
    type: 'session.watch-notice',
    watchId,
    messageId: wakeMessageId(watchId),
    sessionId: FAKE_IDS.session,
    turnId,
    watchedWorkspaceId: watched.workspaceId,
    watchedSession: { id: watched.sessionId, link: linkOf(watched) },
    watchedTurnId: `${watched.sessionId}-turn`,
    state,
    reason,
  }
}

/**
 * A watch that waits, as the record of the session lists it until its wake.
 * It names the watched session of the notice of `wakeNotice` with the same
 * watch ID.
 */
export function waitingWatch(
  watchId: string,
  watched: WatchedSession = debounce,
): SessionWatchWaiting {
  return {
    watchId,
    watchedWorkspaceId: watched.workspaceId,
    watchedSession: { id: watched.sessionId, link: linkOf(watched) },
    watchedTurnId: `${watched.sessionId}-turn`,
    createdAt: FAKE_TIME,
  }
}

/** The watches that wait at the end of a recorded chat of a wait. */
export interface RecordedWait {
  /**
   * The ID of the session that set the watches, in each workspace of the
   * fake. Only that session gets the chat, and only its record lists the
   * watches.
   */
  owner: string
  /** The watches, in the order in which the agent set them. */
  watches: readonly SessionWatchWaiting[]
}

/**
 * The wait of each recorded chat of a wait. The session Address
 * autocomplete set each watch, as the mockups draw it.
 */
export const recordedWaits: Readonly<
  Record<RecordedWaitScenario, RecordedWait>
> = {
  'wake-waiting': {
    owner: FAKE_IDS.session,
    watches: [waitingWatch('debounce-watch')],
  },
  'wake-waiting-two': {
    owner: FAKE_IDS.session,
    watches: [
      waitingWatch('debounce-watch'),
      waitingWatch('cart-watch', otherSession),
    ],
  },
  'wake-waiting-during-turn': {
    owner: FAKE_IDS.session,
    watches: [waitingWatch('debounce-watch')],
  },
}

const waits: ReadonlyMap<string, RecordedWait> = new Map(
  Object.entries(recordedWaits),
)

/** The wait of a recorded chat, or null for a chat with no watch that waits. */
export function recordedWait(scenario: string): RecordedWait | null {
  return waits.get(scenario) ?? null
}
