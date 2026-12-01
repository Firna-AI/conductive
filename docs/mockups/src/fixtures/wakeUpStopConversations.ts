/**
 * The chats of a Stop that cancelled the pending wake-ups of its turn, in
 * Address autocomplete. Each stopped turn set its wake-ups and went on with
 * its work, so its turn still ran when its Stop came. The Stop cancels only
 * those wake-ups. A wake-up that an earlier turn set stays pending.
 */

import { p } from './agentText'
import type { ChatItem, ToolKind } from './conversations'
import type { PersonKey } from './members'
import { autocompleteSessions, sessionLink } from './sessionLinks'
import { checksTurn, checksWakeUp, scheduled } from './wakeUps'

/** The keys of the chats of a Stop that cancelled wake-ups. */
export const wakeUpStopConversationKeys = [
  'wake-up-stop',
  'wake-up-stop-one',
  'wake-up-stop-several',
  'wake-up-stop-from',
  'wake-up-stop-left',
] as const

type WakeUpStopConversationKey = (typeof wakeUpStopConversationKeys)[number]

/** A call of the agent that a Stop cut off. */
function cutOff(id: string, tool: ToolKind, target: string): ChatItem {
  return { kind: 'tool', id, tool, target, status: 'stopped' }
}

/**
 * A turn of Cal that ran the end-to-end suite against the staging address
 * provider. The provider limited the requests, so the agent set two
 * wake-ups to run the suite again, and went on to record the answers of
 * the provider into the test fixtures.
 */
const stagingRun: readonly ChatItem[] = [
  {
    kind: 'user',
    id: 'staging-ask',
    text: 'Run the end-to-end suite of checkout against the staging address provider.',
  },
  {
    kind: 'tool',
    id: 'staging-e2e',
    tool: 'run',
    target: 'npm run e2e -- checkout --provider=staging',
    detail: '12 failed',
    status: 'done',
  },
  scheduled('staging-set-0'),
  scheduled('staging-set-1'),
  {
    kind: 'agent',
    id: 'staging-plan',
    blocks: [
      p(
        'The staging provider limits our requests until it resets at midnight UTC, so 12 tests failed. I set two wake-ups to run the suite again, at 00:30 and at 06:00 UTC. Meanwhile I record the answers of the provider into the test fixtures.',
      ),
    ],
  },
  cutOff('staging-record', 'edit', 'tests/fixtures/provider-recording.json'),
]

/**
 * The turn that the wake-up of the checks started at 09:00. Two checks
 * still ran, so the agent set the next wake-up of the chain, and went on
 * to read the log of the slowest job.
 */
const checksAgain: readonly ChatItem[] = [
  checksWakeUp({ state: 'fired' }),
  {
    kind: 'tool',
    id: 'checks-read',
    tool: 'run',
    target: 'gh pr checks 482',
    detail: '2 pending',
    status: 'done',
  },
  scheduled('checks-again'),
  {
    kind: 'agent',
    id: 'checks-wait',
    blocks: [
      p(
        'Two checks still run. I set a wake-up to read them again at 09:30. Meanwhile I read the log of the slowest job.',
      ),
    ],
  },
  cutOff('checks-log', 'run', 'gh run view --log'),
]

/**
 * A turn of Cal that set three wake-ups to read the checks, and then ran
 * the failed jobs again, which Cal did not ask for.
 */
const watchDay: readonly ChatItem[] = [
  {
    kind: 'user',
    id: 'watch-ask',
    text: 'Keep an eye on the checks of #482 until tomorrow morning, and fix any failure.',
  },
  scheduled('watch-set-0'),
  scheduled('watch-set-1'),
  scheduled('watch-set-2'),
  {
    kind: 'agent',
    id: 'watch-plan',
    blocks: [
      p(
        'I set three wake-ups to read the checks of #482, London time: today at 18:30 and at 21:00, and tomorrow at 09:00. Meanwhile I run the failed jobs again, so that the first read has fresh results.',
      ),
    ],
  },
  cutOff('watch-rerun', 'run', 'gh run rerun --failed'),
]

/**
 * The line of a stopped turn whose Stop cancelled `count` wake-ups: the
 * Stop of a member, of a member who left the org with no `by`, or of the
 * agent of the session of `from`.
 */
function stopped(
  count: number,
  who: { by?: PersonKey; from?: string },
): ChatItem {
  return { kind: 'stopped', id: 'stopped', ...who, cancelledWakeUps: count }
}

/**
 * The agent of the second session of Checkout address autocomplete,
 * Debounce the address lookups to 250 ms, stopped the turn of the staging
 * run with a workspace tool. Its own turn goes on.
 */
const stopper = sessionLink(autocompleteSessions.debounce)

/**
 * The chats of Address autocomplete after `history`, its finished first
 * turn. In `wake-up-stop`, an earlier turn set the wake-up of the checks,
 * which stays pending, and a later turn set two wake-ups before Cal pressed
 * Stop. The other chats change who stopped that turn, or what it set.
 */
export function wakeUpStopConversations(history: readonly ChatItem[]) {
  const earlier = [
    ...history,
    ...checksTurn,
    checksWakeUp({ state: 'pending' }),
  ]
  return {
    'wake-up-stop': [...earlier, ...stagingRun, stopped(2, { by: 'cal' })],
    'wake-up-stop-one': [
      ...history,
      ...checksTurn,
      ...checksAgain,
      stopped(1, { by: 'cal' }),
    ],
    'wake-up-stop-several': [
      ...history,
      ...watchDay,
      stopped(3, { by: 'cal' }),
    ],
    'wake-up-stop-from': [
      ...earlier,
      ...stagingRun,
      stopped(2, { from: stopper }),
    ],
    'wake-up-stop-left': [...earlier, ...stagingRun, stopped(2, {})],
  } as const satisfies Record<WakeUpStopConversationKey, readonly ChatItem[]>
}
