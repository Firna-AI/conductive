import type { SessionLogin } from '../../src/shared/generated/SessionLogin'
import type { Session } from '../../src/shared/generated/Session'
import type { SessionAnchor } from '../../src/shared/generated/SessionAnchor'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import type { MessageSender } from '../../src/shared/generated/MessageSender'
import type { TurnStopRequester } from '../../src/shared/session-stop'

import { HttpError } from '../http'
import { SessionLogins } from './session-login'
import type { ChatTransaction } from './store'
import { TurnLifecycle } from './turn-lifecycle'
import type { ChatDependencies } from './types'

/**
 * Saves a new session and emits its `session.updated`. A caller that names
 * the session gives `title`, so that the first update already holds it.
 */
export async function createSession(
  transaction: ChatTransaction,
  choice: AgentChoice,
  id: string,
  startedBy: MessageSender,
  dependencies: ChatDependencies,
  sourceSessionId: string | null = null,
  login?: SessionLogin,
  anchor?: SessionAnchor,
  title: string | null = null,
): Promise<Session> {
  choice = dependencies.normalizeChoice(choice)
  const metadata = await SessionLogins.initial(
    dependencies,
    id,
    startedBy.id,
    choice.agent,
    login,
  )
  const session: Session = {
    id,
    workspaceId: transaction.workspaceId,
    title,
    choice,
    createdAt: transaction.now,
    closedAt: null,
    activeTurnId: null,
    activeTurnStartedAt: null,
    retryMessageId: null,
    startedBy: {
      id: startedBy.id,
      githubLogin: startedBy.githubLogin,
      displayName: startedBy.displayName,
      avatarUrl: startedBy.avatarUrl,
    },
    sourceSessionId,
    ...(login ? { login } : {}),
    ...(anchor ? { anchor } : {}),
    ...metadata,
  }
  await transaction.saveSession(session)
  await transaction.emit({ type: 'session.updated', session })
  return session
}

export function sameAgent(session: Session, choice: AgentChoice): void {
  if (session.choice.agent !== choice.agent) {
    throw new HttpError(
      409,
      'session_agent_mismatch',
      'Choose the model in a new session.',
    )
  }
}

export async function queueModel(
  transaction: ChatTransaction,
  session: Session,
  commandId: string,
): Promise<void> {
  for (const command of await transaction.pending()) {
    if (command.type === 'model' && command.sessionId === session.id)
      await transaction.removeCommand(command.commandId)
  }
  await transaction.saveCommand({
    type: 'model',
    commandId,
    sessionId: session.id,
    choice: session.choice,
  })
}

export function stopTurn(
  transaction: ChatTransaction,
  session: Session,
  turnId: string,
  commandId: string,
  requester?: TurnStopRequester,
) {
  return new TurnLifecycle(transaction, session).stop(
    turnId,
    commandId,
    requester,
  )
}

export function closeSession(
  transaction: ChatTransaction,
  session: Session,
  stopRunning: boolean,
  commandId: string,
  requester?: TurnStopRequester,
): Promise<Session> {
  return new TurnLifecycle(transaction, session).close(
    stopRunning,
    commandId,
    requester,
  )
}
