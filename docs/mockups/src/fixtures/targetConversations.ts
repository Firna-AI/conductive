/**
 * The chats with the note of a new target branch of Checkout address
 * autocomplete, release/2026.11 in place of main. Each session of the
 * workspace shows the note at its place, as the note of Continue. The note
 * of a call of an agent names the member who sent the message and the
 * session of the agent. The note of a new base of the open pull request on
 * GitHub names the pull request. The open session is Address autocomplete.
 */

import type { TextBlock } from '../../../../src/chat/markdown/agent-blocks'
import { code, p } from './agentText'
import { releaseBranch } from './branches'
import type { ChatItem } from './conversations'
import type { PersonKey } from './members'
import { pullRequest } from './pullRequests'
import {
  autocompleteSessions,
  sessionLink,
  type LinkableSession,
} from './sessionLinks'

/**
 * What gave the workspace its new target branch: a call of an agent, with
 * the member whose message started the turn and the session link of the
 * session of the agent, or a new base of the open pull request on GitHub.
 */
export type TargetSource =
  | { kind: 'call'; by: PersonKey; session: string }
  | { kind: 'github'; number: number; url: string }

/**
 * The note of a new target branch in a session. It belongs to no turn, so
 * it does not fold with the work of the turn of a call. All members see
 * the same chat, so the note of a call records the sender.
 */
export type TargetChangedItem = {
  kind: 'target-changed'
  id: string
  /** The new target branch. */
  target: string
  source: TargetSource
}

/** The keys of the chats with the note of a new target branch. */
export const targetConversationKeys = [
  'retargeted',
  'retargeted-by-member',
  'retargeted-pull-request',
  'retargeted-on-github',
] as const

type TargetConversationKey = (typeof targetConversationKeys)[number]

function note(source: TargetSource): TargetChangedItem {
  return {
    kind: 'target-changed',
    id: 'target-changed',
    target: releaseBranch,
    source,
  }
}

/** The note of the call that `by` asked for in `session`. */
function called(by: PersonKey, session: LinkableSession): TargetChangedItem {
  return note({ kind: 'call', by, session: sessionLink(session) })
}

/**
 * The turn of Cal in Address autocomplete that changes the target branch:
 * his message, the call of the workspace tool, the note at the time of the
 * call, and the reply of the agent. The turn changes no file.
 */
function retarget(ask: string, answer: TextBlock): ChatItem[] {
  return [
    { kind: 'user', id: 'retarget-ask', text: ask },
    {
      kind: 'tool',
      id: 'retarget-call',
      tool: 'run',
      target: `conductive workspaces retarget --base-branch ${releaseBranch}`,
      status: 'done',
    },
    called('cal', autocompleteSessions.autocomplete),
    { kind: 'agent', id: 'retarget-answer', blocks: [answer] },
    { kind: 'turn-end', id: 'retarget-end', duration: '14s', files: [] },
  ]
}

/**
 * The chats of a new target, after `cutOff`, the first turn, which Cal
 * stopped before the agent opened a pull request, or after `history`, the
 * finished first turn, which opened #482. A call before the pull request
 * opens, as Cal and as Priya, a call while #482 is open, and a new base of
 * #482 on GitHub.
 */
export function targetConversations(turns: {
  history: readonly ChatItem[]
  cutOff: readonly ChatItem[]
}): Record<TargetConversationKey, readonly ChatItem[]> {
  const stopped: readonly ChatItem[] = [
    ...turns.cutOff,
    { kind: 'stopped', id: 'stopped', by: 'cal' },
  ]
  return {
    retargeted: [
      ...stopped,
      ...retarget(
        `Change the target branch to \`${releaseBranch}\` before you open the pull request. This fix goes out in that release.`,
        p(
          'Done. The target branch is now ',
          code(releaseBranch),
          '. The pull request will target it.',
        ),
      ),
    ],
    // Priya asked the agent of the second session, and Cal reads the first.
    'retargeted-by-member': [
      ...stopped,
      called('priya', autocompleteSessions.debounce),
    ],
    'retargeted-pull-request': [
      ...turns.history,
      ...retarget(
        `Change the target branch to \`${releaseBranch}\`. This fix goes out in that release.`,
        p(
          'Done. The target branch is now ',
          code(releaseBranch),
          `, and pull request #${pullRequest.number} targets it on GitHub too.`,
        ),
      ),
    ],
    'retargeted-on-github': [
      ...turns.history,
      note({
        kind: 'github',
        number: pullRequest.number,
        url: pullRequest.url,
      }),
    ],
  }
}
