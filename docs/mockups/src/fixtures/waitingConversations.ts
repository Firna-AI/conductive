import type { AgentSessionLink } from '../../../../src/shared/generated/AgentSessionLink'
import { code, p } from './agentText'
import type { ChatItem, ConversationKey } from './conversations'
import {
  autocompleteSessions,
  savedCartsSession,
  sessionLink,
  type LinkableSession,
} from './sessionLinks'
import { debounceHandOff, done, postcodeStart } from './wakeConversations'
import type { Workspace } from './workspaces'

/**
 * A watch of this session whose watched turn has not ended yet, in the
 * shape of an entry of `waitingWatches` on the record of the session. The
 * chat shows one waiting line for each, with the chip of the watched
 * session. A wake or a Stop removes the watch.
 */
export type WaitingWatch = {
  watchId: string
  watchedWorkspaceId: string
  /** The watched session and its link, which shows as its chip. */
  watchedSession: AgentSessionLink
  /** The one turn whose end the watch waits for. */
  watchedTurnId: string
  /** When the agent set the watch, in Unix milliseconds. */
  createdAt: number
}

/** The keys of the chats in which watches wait, for the workspace state. */
export const waitingConversationKeys = [
  'wake-waiting',
  'wake-waiting-two',
  'wake-waiting-during-turn',
] as const

type WaitingConversationKey = (typeof waitingConversationKeys)[number]

/** The chats in which watches wait while a turn of this session runs. */
export const waitingRunningConversations: readonly WaitingConversationKey[] = [
  'wake-waiting-during-turn',
]

const { debounce } = autocompleteSessions

/** The ID of a workspace: the last part of its link. */
function workspaceIdOf(workspace: Workspace): string {
  return workspace.link.slice(workspace.link.lastIndexOf('/') + 1)
}

/** A watch of Address autocomplete that waits for the turn of `session`. */
function watchOf(
  watchId: string,
  session: LinkableSession,
  createdAt: number,
): WaitingWatch {
  return {
    watchId,
    watchedWorkspaceId: workspaceIdOf(session.workspace),
    watchedSession: { id: session.id, link: sessionLink(session) },
    watchedTurnId: `${session.key}-turn`,
    createdAt,
  }
}

/** The time of the hand-off, whose calls set the watches. */
const handOffAt = Date.UTC(2026, 11, 1, 14, 2)

const debounceWatch = watchOf('debounce-watch', debounce, handOffAt)
const cartWatch = watchOf('cart-watch', savedCartsSession, handOffAt + 6_000)

/**
 * The turn of Address autocomplete that gives work to two sessions and
 * watches the turn of each: the debounce to a new session of the
 * workspace, and a restored address to the session of Saved carts,
 * `W-402`. The agent then ends its reply, so the session waits for both
 * turns with no turn of its own.
 */
const twoHandOffs: readonly ChatItem[] = [
  {
    kind: 'user',
    id: 'hand-off',
    text: 'Give the debounce of the address lookups to a new session, and ask Saved carts to fill a restored address with `setAddress`. When their turns end, check their work.',
  },
  done('hand-out', 'conductive sessions create'),
  done('watch-turn', 'conductive sessions watch'),
  done('send-cart', 'conductive sessions send'),
  done('watch-cart', 'conductive sessions watch'),
  {
    kind: 'agent',
    id: 'handed-off',
    blocks: [
      p(
        `I started ${sessionLink(debounce)} with the debounce, and I asked ${sessionLink(savedCartsSession)} to fill a restored address with `,
        code('setAddress'),
        '. This session goes on when each turn ends.',
      ),
    ],
  },
  { kind: 'turn-end', id: 'hand-off-end', duration: '24s', files: [] },
]

/**
 * The watches that wait in each chat, in the order in which the agent set
 * them, as the record of the session lists them. A wake or a Stop removes
 * its watch, so the other chats have none.
 */
const waitingWatches: Partial<
  Record<ConversationKey, readonly WaitingWatch[]>
> = {
  'wake-waiting': [debounceWatch],
  'wake-waiting-two': [debounceWatch, cartWatch],
  'wake-waiting-during-turn': [debounceWatch],
} satisfies Record<WaitingConversationKey, readonly WaitingWatch[]>

/** The watches of the session that wait in `conversation`, if any. */
export function waitingWatchesIn(
  conversation: ConversationKey,
): readonly WaitingWatch[] | undefined {
  return waitingWatches[conversation]
}

/**
 * The keys of the sessions of Checkout address autocomplete whose turns
 * `conversation` waits for. Those sessions work while the chat shows.
 */
export function watchedSessionKeys(
  conversation: ConversationKey,
): ReadonlySet<string> {
  const ids = new Set(
    (waitingWatches[conversation] ?? []).map(
      (watch) => watch.watchedSession.id,
    ),
  )
  const watched = Object.values(autocompleteSessions).filter((session) =>
    ids.has(session.id),
  )
  return new Set(watched.map((session) => session.key))
}

/**
 * The chats of Address autocomplete while its watches wait, after
 * `history`, its finished first turn. They are the chats of
 * `wakeConversations` before the wake: the agent ended its reply, or Cal
 * started a turn after the hand-off.
 */
export function waitingConversations(history: readonly ChatItem[]) {
  return {
    'wake-waiting': [...history, ...debounceHandOff],
    'wake-waiting-two': [...history, ...twoHandOffs],
    'wake-waiting-during-turn': [
      ...history,
      ...debounceHandOff,
      ...postcodeStart,
      { kind: 'working', id: 'working', elapsed: '1m 40s' },
    ],
  } as const satisfies Record<WaitingConversationKey, readonly ChatItem[]>
}
