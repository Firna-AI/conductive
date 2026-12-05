import type { WorkspaceTargetChanged } from '../../shared/chat-events'
import { record, safeCount, text, UnreadableResponse } from './json'
import { label } from './read-changed-file'
import { readMember } from './read-continued'

/**
 * What gave the workspace its new target branch: the call of an agent, with
 * the member who sent the message and the session of the agent, or a new
 * base of the open pull request on GitHub.
 */
function readSource(value: unknown): WorkspaceTargetChanged['source'] {
  const source = record(value, 'source')
  if (source.kind === 'call') {
    const session = record(source.session, 'session')
    return {
      kind: 'call',
      member: readMember(source.member),
      session: {
        id: text(session.id),
        workspaceId: text(session.workspaceId),
        link: text(session.link),
      },
    }
  }
  if (source.kind === 'github') {
    const pullRequest = record(source.pullRequest, 'pull request')
    return {
      kind: 'github',
      pullRequest: {
        number: safeCount(pullRequest.number),
        url: text(pullRequest.url),
      },
    }
  }
  throw new UnreadableResponse('source')
}

/**
 * The note of a new target branch of the workspace in one session.
 * `baseBranch` stays the real name, and the optional label hides each
 * secret value in it. A source that this app does not know makes the whole
 * note unreadable. So the chat skips the note, as an older tab does, and
 * never shows a note without its source.
 */
export function readTargetChanged(
  source: Record<string, unknown>,
): WorkspaceTargetChanged {
  const displayBaseBranch = label(source.displayBaseBranch)
  return {
    type: 'workspace.target-changed',
    sessionId: text(source.sessionId),
    noteId: text(source.noteId),
    baseBranch: text(source.baseBranch),
    ...(displayBaseBranch === undefined ? {} : { displayBaseBranch }),
    source: readSource(source.source),
  }
}
