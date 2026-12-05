import { HttpError } from '../http'
import type { AgentToolServices } from './services'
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
  if (
    !turn ||
    turn.workspaceId !== caller.workspaceId ||
    turn.turnId !== turnId ||
    !turn.sessionId
  ) {
    throw new HttpError(
      403,
      'calling_turn_required',
      'Start this request from an active agent turn.',
    )
  }
  const { sender } = access
  if (!sender)
    throw new HttpError(
      403,
      'membership_required',
      'The workspace needs a current org member.',
    )
  return { turn, sender }
}
