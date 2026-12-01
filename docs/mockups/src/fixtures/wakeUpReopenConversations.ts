/**
 * The chats of a closed session that its wake-up opens again. Cal closed
 * the tab of Watch the checks of #482 after its agent set the wake-up of
 * the checks. At 09:00 the next morning, the wake-up opens the session
 * again, and its line starts the turn.
 */

import type { ChatItem } from './conversations'
import { checksWakeUp, readingChecks, watchChecksTurn } from './wakeUps'

/**
 * The keys of the chats of the reopen. `wake-up-reopened` is the chat of
 * the session that opened again. The two others show Address autocomplete,
 * the first session of the workspace: before the wake-up, with the closed
 * session in the session history, and at the wake-up, with the tab of the
 * session that comes back to the row.
 */
export const wakeUpReopenConversationKeys = [
  'wake-up-reopened',
  'wake-up-reopen-history',
  'wake-up-reopened-other-tab',
] as const

type WakeUpReopenConversationKey = (typeof wakeUpReopenConversationKeys)[number]

/**
 * The chats of the reopen. `history` is the finished first turn of Address
 * autocomplete, which that session shows.
 */
export function wakeUpReopenConversations(history: readonly ChatItem[]) {
  return {
    'wake-up-reopened': [
      ...watchChecksTurn,
      checksWakeUp({ state: 'fired' }),
      ...readingChecks('6s'),
    ],
    'wake-up-reopen-history': history,
    'wake-up-reopened-other-tab': history,
  } as const satisfies Record<WakeUpReopenConversationKey, readonly ChatItem[]>
}
