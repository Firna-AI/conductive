import { TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import type { AgentToolServices } from './services'
import type { CallingWorkspace } from './store'
import { memberSender } from './store'
import { HttpError } from '../http'
import { readJsonObject } from '../http/json-body'
import { identifier } from '../chat/inputs'
import { warnWorker } from '../warnings'

export async function watchSessionFromTool(
  request: Request,
  db: D1Database,
  caller: CallingWorkspace,
  services: AgentToolServices,
  workspaceId: string,
  sessionId: string,
) {
  const turnId = request.headers.get(TOOL_TURN_HEADER)
  const call = turnId
    ? await services.callingWatchTurn(caller.workspaceId, turnId)
    : null
  if (
    !call ||
    call.turn.workspaceId !== caller.workspaceId ||
    call.turn.turnId !== turnId ||
    !call.turn.sessionId
  )
    throw new HttpError(
      403,
      'calling_turn_required',
      'Start this request from an active agent turn.',
    )
  const { turn, calledAt } = call
  if (!(await memberSender(db, caller.orgId, turn.senderUserId)))
    throw new HttpError(
      403,
      'membership_required',
      'The workspace needs a current org member.',
    )
  const body = await readJsonObject(request)
  const result = await services.watchSession({
    orgId: caller.orgId,
    workspaceId,
    sessionId,
    caller: turn,
    ...(body.turnId !== undefined && { turnId: identifier(body.turnId) }),
  })
  if (result.state === 'watching') {
    try {
      await services.recordSessionWatchWaiting({
        caller: turn,
        watchId: result.watchId,
        watchedWorkspaceId: result.workspace.id,
        watchedSession: result.session,
        watchedTurnId: result.turnId,
        createdAt: calledAt,
      })
    } catch {
      warnWorker({ kind: 'session_watch_waiting_write_failed' })
    }
  }
  return Response.json(result)
}
