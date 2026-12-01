import type { WakeUpFailure } from '../../src/shared/generated/WakeUpFailure'
import type { Session } from '../../src/shared/generated/Session'
import type { SessionLogin } from '../../src/shared/generated/SessionLogin'
import { readUser } from '../data/users'
import type { AppEnv } from '../env'
import { memberSender } from '../tools/store'
import { SenderAccessDenied } from './login-access'
import {
  resolveNoticeDestination,
  type AdmittedNotice,
  type NoticeDestination,
} from './notice-destination'
import type { ChatOperation } from './operation'
import { findChatWorkspace } from './queries'
import type { StoredTurn } from './types'

interface WakeOrigin {
  orgId: string
  sessionId: string
  senderUserId: string
}

type CurrentWakeFailure = Exclude<WakeUpFailure, { kind: 'session-closed' }>
type WakeAdmission =
  | ({ kind: 'admitted' } & AdmittedNotice)
  | CurrentWakeFailure
  | { kind: 'session-unavailable' }
  | { kind: 'session-closing' }
type SenderAccess =
  | ({ kind: 'admitted' } & Pick<AdmittedNotice, 'session' | 'user'>)
  | Exclude<CurrentWakeFailure, { kind: 'archived' }>

/** The caller holds the chat queue. A running turn keeps its sender. */
export async function admitWake(
  operation: ChatOperation,
  origin: WakeOrigin,
  env: AppEnv,
  {
    retryTurn,
    scheduled,
  }: {
    retryTurn?: Pick<StoredTurn, 'id' | 'senderId'>
    scheduled?: true
  } = {},
): Promise<WakeAdmission> {
  const workspace = await findChatWorkspace(
    env.DB,
    origin.orgId,
    operation.workspaceId,
  )
  if (!workspace || workspace.archivedAt !== null) return { kind: 'archived' }
  const source = await operation.read((view) => view.session(origin.sessionId))
  if (!source || (source.closedAt !== null && !scheduled))
    return { kind: 'session-unavailable' }
  if (scheduled && !retryTurn && source.activeTurnId !== null) {
    const turnId = source.activeTurnId
    const active = await operation.read((view) => view.turn(turnId))
    if (active?.closeAfterStop) return { kind: 'session-closing' }
  }
  const destination: NoticeDestination = retryTurn
    ? { kind: 'existing', turnId: retryTurn.id, senderId: retryTurn.senderId }
    : await operation.read((view) =>
        resolveNoticeDestination(view, source, origin.senderUserId),
      )
  const sender = await wakeSenderAccess(
    operation,
    env,
    origin.orgId,
    source,
    scheduled ? origin.senderUserId : destination.senderId,
  )
  if (sender.kind !== 'admitted') return sender
  if (sender.user.id !== destination.senderId) {
    const receiver = await wakeSenderAccess(
      operation,
      env,
      origin.orgId,
      source,
      destination.senderId,
    )
    if (receiver.kind !== 'admitted') return receiver
    return { ...sender, session: receiver.session, destination }
  }
  return { ...sender, destination }
}

async function wakeSenderAccess(
  operation: ChatOperation,
  env: AppEnv,
  orgId: string,
  source: Session,
  senderId: string,
): Promise<SenderAccess> {
  const member = await memberSender(env.DB, orgId, senderId)
  const user = member ? await readUser(env.DB, senderId) : null
  if (!user) return { kind: 'sender-unavailable' }
  try {
    const observed = await operation.logins.observe(
      source.id,
      undefined,
      user.id,
    )
    if (observed.login)
      return { kind: 'admitted', session: observed.session, user }
    return wakeLoginFailure(observed)
  } catch (error) {
    if (error instanceof SenderAccessDenied)
      return { kind: 'sender-unavailable' }
    throw error
  }
}

export function wakeLoginFailure({
  session,
  owner,
}: {
  session: Session
  owner: SessionLogin | null
}): Extract<WakeUpFailure, { kind: 'login-not-shared' | 'login-unavailable' }> {
  if (session.loginAvailable && !session.loginShared)
    return { kind: 'login-not-shared' }
  return {
    kind: 'login-unavailable',
    agent: session.choice.agent,
    owner: owner ?? session.login ?? null,
  }
}
