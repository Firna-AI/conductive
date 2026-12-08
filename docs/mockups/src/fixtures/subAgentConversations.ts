/**
 * The chats of a turn whose agent starts sub-agents and a background
 * command. The member asks for address autocomplete and a merge after the
 * checks. The agent starts a sub-agent for the address book, builds the
 * form, opens pull request #482, starts a sub-agent that reviews the form,
 * and watches the checks in the background. Then it ends its reply, and the
 * turn waits for that work.
 */

import { code, p } from './agentText'
import type { ChatItem, ToolCallItem, ToolKind } from './conversations'
import type { ShownProgress } from '../../../../src/ui/components/chat/shownProgress'

/** The keys of these chats, for the workspace state. */
export const subAgentConversationKeys = [
  'sub-agents-running',
  'sub-agents-done',
  'sub-agents-failed',
  'sub-agents-stopped',
] as const

type SubAgentConversationKey = (typeof subAgentConversationKeys)[number]

/** The chats in which the turn still runs, so the composer shows Stop. */
export const subAgentRunningConversations: readonly SubAgentConversationKey[] =
  ['sub-agents-running', 'sub-agents-done', 'sub-agents-failed']

/** A length of time in milliseconds. */
function time(minutes: number, seconds: number): number {
  return (minutes * 60 + seconds) * 1000
}

function tool(
  id: string,
  kind: ToolKind,
  target: string,
  detail?: string,
): ToolCallItem {
  return { kind: 'tool', id, tool: kind, target, detail, status: 'done' }
}

/** A call of the `Agent` tool that runs a sub-agent. */
function agent(
  id: string,
  description: string,
  status: ToolCallItem['status'],
  progress: ShownProgress,
): ToolCallItem {
  return {
    kind: 'tool',
    id,
    tool: 'other',
    target: 'Agent',
    detail: description,
    status,
    progress,
  }
}

const addressBookTask = 'Move the address book to the autocomplete fields'

const reviewTask = 'Review the accessibility of the checkout form'

/** The sub-agent that moves the address book, while it works. */
const addressBook = agent('address-book', addressBookTask, 'running', {
  steps: 41,
  activity: 'Editing src/app/account/AddressBook.tsx',
  elapsedMs: time(26, 50),
})

/** The sub-agent that reviews the form, while it works. */
const review = agent('review', reviewTask, 'running', {
  steps: 14,
  activity: 'Reading src/app/checkout/AddressForm.tsx',
  elapsedMs: time(12, 3),
})

/** The watch of the checks, which runs in the background until they end. */
const watch: ToolCallItem = {
  ...tool('watch-checks', 'run', 'gh pr checks 482 --watch'),
  status: 'running',
}

/**
 * The turn up to the end of the reply. The first run of tool calls holds
 * the sub-agent of the address book. A newer run follows it, so the run is
 * folded while the turn runs. The second run is the newest, so it shows
 * its calls.
 */
function turn(calls: {
  addressBook: ToolCallItem
  review: ToolCallItem
  watch: ToolCallItem
}): ChatItem[] {
  return [
    {
      kind: 'user',
      id: 'ask',
      text: 'Add address autocomplete to the checkout form, and use it in the address book too. Merge the pull request when its checks pass.',
    },
    {
      kind: 'agent',
      id: 'plan',
      blocks: [
        p(
          "I'll build the autocomplete in the checkout form. A helper agent moves the address book meanwhile.",
        ),
      ],
    },
    tool('read-form', 'read', 'src/app/checkout/AddressForm.tsx'),
    tool('read-proxy', 'read', 'src/app/api/places/route.ts'),
    calls.addressBook,
    {
      kind: 'agent',
      id: 'approach',
      blocks: [
        p(
          "The proxy already returns predictions. I'll add a ",
          code('useAddressAutocomplete'),
          ' hook and show suggestions under the first address line.',
        ),
      ],
    },
    tool(
      'create-hook',
      'create',
      'src/app/checkout/useAddressAutocomplete.ts',
      '+64',
    ),
    tool('edit-form', 'edit', 'src/app/checkout/AddressForm.tsx', '+38 −6'),
    tool('unit', 'run', 'npm test -- checkout', '14 passed'),
    tool('pr', 'run', 'gh pr create --fill', '#482'),
    calls.review,
    calls.watch,
    {
      kind: 'agent',
      id: 'reply',
      blocks: [
        p('Opened pull request #482. Checkout now suggests addresses.'),
        p(
          "A helper agent reviews the accessibility of the form, and another moves the address book. I'm watching the checks, and I'll merge when they pass and both helpers are done.",
        ),
      ],
    },
  ]
}

const running = turn({ addressBook, review, watch })

/** The chats of the turn while its sub-agents work, and after they end. */
export const subAgentConversations = {
  'sub-agents-running': [
    ...running,
    { kind: 'working', id: 'working', elapsed: '27m 28s' },
  ],
  'sub-agents-done': [
    ...turn({
      addressBook: {
        ...addressBook,
        status: 'done',
        progress: { steps: 52, elapsedMs: time(31, 5) },
      },
      review: {
        ...review,
        status: 'done',
        progress: { steps: 22, elapsedMs: time(16, 40) },
      },
      watch,
    }),
    {
      kind: 'agent',
      id: 'helpers-done',
      blocks: [
        p(
          "Both helper agents are done. The review found no problems. I'm still watching the checks.",
        ),
      ],
    },
    { kind: 'working', id: 'working', elapsed: '32m 10s' },
  ],
  'sub-agents-failed': [
    ...turn({
      addressBook,
      review: {
        ...review,
        status: 'failed',
        progress: { steps: 9, elapsedMs: time(4, 12) },
      },
      watch,
    }),
    {
      kind: 'agent',
      id: 'review-failed',
      blocks: [
        p(
          "The review ended with an error. I'll check the labels and the keyboard order of the form myself.",
        ),
      ],
    },
    { kind: 'working', id: 'working', elapsed: '27m 28s' },
  ],
  'sub-agents-stopped': [
    ...turn({
      addressBook: {
        ...addressBook,
        status: 'stopped',
        progress: { steps: 41, elapsedMs: time(26, 53) },
      },
      review: {
        ...review,
        status: 'stopped',
        progress: { steps: 14, elapsedMs: time(12, 6) },
      },
      watch: { ...watch, status: 'stopped' },
    }),
    { kind: 'stopped', id: 'stopped', by: 'cal' },
  ],
} as const satisfies Record<SubAgentConversationKey, readonly ChatItem[]>
