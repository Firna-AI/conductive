import type { Session } from '../../src/shared/generated/Session'

export function toolSessionFields(session: Session) {
  return {
    id: session.id,
    workspaceId: session.workspaceId,
    title: session.title,
    choice: session.choice,
    createdAt: session.createdAt,
    closedAt: session.closedAt,
    activeTurnId: session.activeTurnId,
    activeTurnStartedAt: session.activeTurnStartedAt,
    retryMessageId: session.retryMessageId,
    startedBy: session.startedBy,
    login: session.login,
    defaultLogin: session.defaultLogin,
    anchor: session.anchor,
    sourceSessionId: session.sourceSessionId,
    loginAvailable: session.loginAvailable,
    loginShared: session.loginShared,
  } satisfies Record<Exclude<keyof Session, 'waitingWatches'>, unknown>
}
