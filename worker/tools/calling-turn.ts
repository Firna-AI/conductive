import type { MessageSender } from '../../src/shared/generated/MessageSender'

import { HttpError } from '../http'
import type { AgentToolServices, CallingTurn } from './services'
import {
  callingToolAccess,
  invalidWorkspaceToken,
  type CallingWorkspace,
} from './store'

export async function requireCallingToolTurn(
  db: D1Database,
  caller: CallingWorkspace,
  turnId: string | null,
  services: AgentToolServices,
) {
  const turn = turnId
    ? await services.callingTurn(caller.workspaceId, turnId)
    : null
  const access = await callingToolAccess(db, caller, turn?.senderUserId ?? null)
  if (!access) throw invalidWorkspaceToken()
  return checkedCallingTurn(caller, turnId, turn, access.sender)
}

/** Check D1 access before the final turn read of a paid image attempt. */
export async function requireCallingToolTurnAfterAccess(
  db: D1Database,
  caller: CallingWorkspace,
  turnId: string | null,
  senderUserId: string,
  services: AgentToolServices,
) {
  const access = await callingToolAccess(db, caller, senderUserId)
  if (!access) throw invalidWorkspaceToken()
  const turn = turnId
    ? await services.callingTurn(caller.workspaceId, turnId)
    : null
  if (turn?.senderUserId !== senderUserId) throw callingTurnRequired()
  return checkedCallingTurn(caller, turnId, turn, access.sender)
}

function checkedCallingTurn(
  caller: CallingWorkspace,
  turnId: string | null,
  turn: CallingTurn | null,
  sender: MessageSender | null,
) {
  if (
    !turn ||
    turn.workspaceId !== caller.workspaceId ||
    turn.turnId !== turnId ||
    !turn.sessionId
  )
    throw callingTurnRequired()
  if (!sender) throw membershipRequired()
  return { turn, sender }
}

function callingTurnRequired(): HttpError {
  return new HttpError(
    403,
    'calling_turn_required',
    'Start this request from an active agent turn.',
  )
}

function membershipRequired(): HttpError {
  return new HttpError(
    403,
    'membership_required',
    'The workspace needs a current org member.',
  )
}
