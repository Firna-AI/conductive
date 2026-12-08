import { p } from './agentText'
import type { ChatItem } from './conversations'
import { savedCartsMessage } from './newWorkspaceConversations'

/** The keys of the chats of the Google sign-in, for the workspace state. */
export const googleSignInConversationKeys = ['gemini-turn'] as const

/**
 * The chats of Saved carts, whose first message runs on a Gemini model of
 * Antigravity. Cal signed in to Google once, so its first turn runs with
 * no sign-in in this workspace.
 */
export const googleSignInConversations = {
  'gemini-turn': [
    { kind: 'user', id: 'ask', text: savedCartsMessage },
    {
      kind: 'agent',
      id: 'plan',
      blocks: [p("I'll check how the cart is stored today.")],
    },
    {
      kind: 'tool',
      id: 'read-cart',
      tool: 'read',
      target: 'src/lib/cart.ts',
      status: 'done',
    },
    {
      kind: 'tool',
      id: 'search-cart-table',
      tool: 'search',
      target: 'model Cart',
      status: 'running',
    },
    { kind: 'working', id: 'working', elapsed: '9s' },
  ],
} as const satisfies Record<
  (typeof googleSignInConversationKeys)[number],
  readonly ChatItem[]
>
