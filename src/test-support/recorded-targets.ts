import type { MessageSender } from '../shared/generated/MessageSender'
import type { UserMessage } from '../shared/generated/UserMessage'
import type { ChatEvent, WorkspaceTargetChanged } from '../shared/chat-events'
import { sessionLink } from '../shared/session-link'
import { releaseBranch } from '../../docs/mockups/src/fixtures/branches'
import { pullRequest } from '../../docs/mockups/src/fixtures/pullRequests'
import { FAKE_IDS, FAKE_ORIGIN, FAKE_TIME, fakeUsers } from './fixtures/core'
import { senderSnapshot } from './fixtures/workspaces'

/** The recorded chats with the note of a new target branch. */
export type RecordedTargetScenario =
  | 'retargeted'
  | 'retargeted-by-member'
  | 'retargeted-pull-request'
  | 'retargeted-on-github'

/** The turn of the call, after the first turn of the recorded chats. */
const at = { sessionId: FAKE_IDS.session, turnId: 'turn-2' }

/** The note of a new target, release/2026.11, from `source`. */
function note(
  noteId: string,
  source: WorkspaceTargetChanged['source'],
): WorkspaceTargetChanged {
  return {
    type: 'workspace.target-changed',
    sessionId: FAKE_IDS.session,
    noteId,
    baseBranch: releaseBranch,
    source,
  }
}

/** The note of a call that `member` sent to the agent of the session `from`. */
function called(member: MessageSender, from: string): WorkspaceTargetChanged {
  const { org, workspace } = FAKE_IDS
  return note(`retarget-${from}`, {
    kind: 'call',
    member,
    session: {
      id: from,
      workspaceId: workspace,
      link: sessionLink(FAKE_ORIGIN, org, workspace, from),
    },
  })
}

/**
 * The recorded chats with the note of a new target branch, release/2026.11
 * in place of main, as the mockups draw them at `app/banner/retargeted`.
 * Each chat follows `stopped`, the first turn, which the sender stopped
 * before the agent opened a pull request, or `history`, the finished first
 * turn, which opened the pull request. A call of the sender in the open
 * session, a call of Priya in the second session, a call while the pull
 * request is open, and a new base of the pull request on GitHub. `message`
 * is the first message of the session.
 */
export function recordedTargets(
  turns: { history: readonly ChatEvent[]; stopped: readonly ChatEvent[] },
  message: UserMessage,
): Readonly<Record<RecordedTargetScenario, readonly ChatEvent[]>> {
  const sender = senderSnapshot(message.sender)
  const askId = 'retarget-ask'
  /**
   * The turn of the sender that asks for the new target: the call, the note
   * at the time of the call, and the answer.
   */
  const retarget = (ask: string, answer: string): ChatEvent[] => [
    {
      type: 'message.accepted',
      message: { ...message, id: askId, text: ask },
    },
    {
      ...at,
      type: 'turn.started',
      senderId: sender.id,
      choice: message.choice,
      startedAt: FAKE_TIME,
      messageIds: [askId],
    },
    {
      ...at,
      type: 'tool.updated',
      tool: {
        id: 'retarget-call',
        kind: 'run',
        target: `conductive workspaces retarget --base-branch ${releaseBranch}`,
        detail: null,
        omittedDetailBytes: 0,
        state: 'done',
      },
    },
    called(sender, FAKE_IDS.session),
    {
      ...at,
      type: 'assistant.completed',
      messageId: 'retarget-answer',
      text: answer,
      userMessageIds: [askId],
    },
    {
      ...at,
      type: 'turn.completed',
      state: 'finished',
      durationMs: 14_000,
      files: [],
      omittedFileCount: 0,
      userMessageIds: [askId],
    },
  ]
  return {
    retargeted: [
      ...turns.stopped,
      ...retarget(
        `Change the target branch to \`${releaseBranch}\` before you open the pull request. This fix goes out in that release.`,
        `Done. The target branch is now \`${releaseBranch}\`. The pull request will target it.`,
      ),
    ],
    'retargeted-by-member': [
      ...turns.stopped,
      called(senderSnapshot(fakeUsers[1]), 'debounce'),
    ],
    'retargeted-pull-request': [
      ...turns.history,
      ...retarget(
        `Change the target branch to \`${releaseBranch}\`. This fix goes out in that release.`,
        `Done. The target branch is now \`${releaseBranch}\`, and pull request #${pullRequest.number} targets it on GitHub too.`,
      ),
    ],
    'retargeted-on-github': [
      ...turns.history,
      note('retarget-github', {
        kind: 'github',
        pullRequest: { number: pullRequest.number, url: pullRequest.url },
      }),
    ],
  }
}
