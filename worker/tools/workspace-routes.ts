import type { AgentWorkspaceResponse } from '../../src/shared/generated/AgentWorkspaceResponse'

import { MACHINE_PATHS, TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { sessionTitleFrom } from '../../src/shared/session-title'
import { HttpError } from '../http'
import { identifier, invalidInput } from '../chat/inputs'
import { readJsonObject } from '../http/json-body'
import { readWorkspaceMove } from '../app-api/feature-workspaces-data'
import { requireCallingToolTurn } from './calling-turn'
import type {
  AgentToolServices,
  CallingTurn,
  ToolWorkspaceWrite,
} from './services'
import type { CallingWorkspace } from './store'
import { toolWorkspaceDetail } from './workspace-data'
import { workspaceMoveInput } from './workspace-move-input'

const WORKSPACE_ROUTE = new RegExp(
  `^${MACHINE_PATHS.workspaces}/([^/]+)(?:/(rename|move|archive|retarget))?$`,
)

export function workspaceToolMethods(path: string): string[] | null {
  const match = path.match(WORKSPACE_ROUTE)
  return match ? [match[2] === undefined ? 'GET' : 'POST'] : null
}

function target(value: string, caller: CallingWorkspace): string {
  try {
    return value === 'current' ? caller.workspaceId : decodeURIComponent(value)
  } catch {
    throw new HttpError(
      404,
      'workspace_not_found',
      'The workspace is not available.',
    )
  }
}

export async function readWorkspaceFromTool(
  url: URL,
  db: D1Database,
  caller: CallingWorkspace,
  origin: string,
  now: number,
): Promise<AgentWorkspaceResponse | null> {
  const match = url.pathname.match(WORKSPACE_ROUTE)
  if (!match || match[2] !== undefined) return null
  return {
    workspace: await toolWorkspaceDetail(
      db,
      caller.orgId,
      target(match[1], caller),
      origin,
      now,
    ),
  }
}

export async function writeWorkspaceFromTool(
  request: Request,
  url: URL,
  db: D1Database,
  caller: CallingWorkspace,
  services: AgentToolServices,
  origin: string,
  now: number,
): Promise<Response | null> {
  const match = url.pathname.match(WORKSPACE_ROUTE)
  if (!match || !match[2]) return null
  const { sender, turn } = await requireCallingToolTurn(
    db,
    caller,
    request.headers.get(TOOL_TURN_HEADER),
    services,
  )
  const workspaceId = target(match[1], caller)
  await toolWorkspaceDetail(db, caller.orgId, workspaceId, origin, now)
  const input = await workspaceWriteInput(request, match[2], turn, {
    orgId: caller.orgId,
    workspaceId,
    senderUserId: sender.id,
  })
  const result = await services.writeWorkspace(input)
  const move =
    input.kind === 'move' && input.target === undefined
      ? await readWorkspaceMove(db, caller.orgId, workspaceId)
      : undefined
  const workspace = await toolWorkspaceDetail(
    db,
    caller.orgId,
    workspaceId,
    origin,
    now,
  )
  return Response.json({
    workspace:
      result?.baseBranch === undefined
        ? workspace
        : { ...workspace, baseBranch: result.baseBranch },
    ...(result?.notice !== undefined && { notice: result.notice }),
    ...(input.kind === 'move' &&
      input.target?.kind === 'parent' &&
      input.sectionId !== undefined &&
      input.sectionId !== workspace.section.id && {
        notice: 'The workspace joined the section of its parent.',
      }),
    ...(move?.nested &&
      move.root && {
        notice: `Move W-${move.root.number} to move this workspace.`,
      }),
  } satisfies AgentWorkspaceResponse)
}

async function workspaceWriteInput(
  request: Request,
  action: string,
  turn: CallingTurn,
  writer: Pick<ToolWorkspaceWrite, 'orgId' | 'workspaceId' | 'senderUserId'>,
): Promise<ToolWorkspaceWrite> {
  if (action === 'archive') return { ...writer, kind: 'archive' }
  const body = await readJsonObject(request)
  switch (action) {
    case 'rename':
      return {
        ...writer,
        kind: 'rename',
        name: sessionTitleFrom(identifier(body.name)) ?? invalidInput(),
      }
    case 'move':
      return { ...writer, ...workspaceMoveInput(body) }
    case 'retarget':
      return {
        ...writer,
        kind: 'retarget',
        baseBranch: identifier(body.baseBranch),
        callerWorkspaceId: turn.workspaceId,
        callerSessionId: turn.sessionId,
      }
    default:
      return invalidInput()
  }
}
