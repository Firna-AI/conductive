import type { AgentAddQueueEntryRequest } from '../../src/shared/generated/AgentAddQueueEntryRequest'
import type { AgentListMergeQueuesRequest } from '../../src/shared/generated/AgentListMergeQueuesRequest'
import type { AgentRemoveQueueEntryRequest } from '../../src/shared/generated/AgentRemoveQueueEntryRequest'
import type { ReorderMergeQueue } from '../../src/shared/generated/ReorderMergeQueue'
import type { RequestQueueMerge } from '../../src/shared/generated/RequestQueueMerge'
import { MACHINE_PATHS, TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { readMergeWorkspace } from '../github/merge-access'
import { HttpError } from '../http'
import { readJsonObject } from '../http/json-body'
import type { QueueMemberAction } from '../merge-queue/contracts'
import { requireCallingToolTurn } from './calling-turn'
import { readToolMergeQueue } from './merge-queue-data'
import type { AgentToolServices } from './services'
import type { CallingWorkspace } from './store'

const MERGE_QUEUE_WRITE = new RegExp(
  `^${MACHINE_PATHS.workspaces}/([^/]+)/merge-queue/(add|remove|move|merge)$`,
)

export function mergeQueueToolMethods(path: string): string[] | null {
  return MERGE_QUEUE_WRITE.test(path) ? ['POST'] : null
}

function invalidInput(): never {
  throw new HttpError(
    400,
    'invalid_input',
    'Check the merge queue request and try again.',
  )
}

export function mergeQueueListInput(
  query: URLSearchParams,
): AgentListMergeQueuesRequest {
  const repositoryId = query.get('repositoryId')
  if (repositoryId === '') return invalidInput()
  return repositoryId === null ? {} : { repositoryId }
}

function target(value: string, caller: CallingWorkspace) {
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

async function readAction(
  request: Request,
  action: string,
): Promise<QueueMemberAction> {
  const body = await readJsonObject(request).catch((error: unknown) => {
    if (error instanceof HttpError && error.code === 'invalid_json')
      return invalidInput()
    throw error
  })
  switch (action) {
    case 'add':
      return { kind: 'add' } satisfies AgentAddQueueEntryRequest & {
        kind: 'add'
      }
    case 'remove': {
      const { removeEntriesAbove } = body
      if (
        removeEntriesAbove !== undefined &&
        typeof removeEntriesAbove !== 'boolean'
      )
        return invalidInput()
      const input: AgentRemoveQueueEntryRequest =
        removeEntriesAbove === undefined ? {} : { removeEntriesAbove }
      return { kind: 'remove', ...input }
    }
    case 'move': {
      const { beforeWorkspaceId } = body
      if (
        beforeWorkspaceId !== null &&
        (typeof beforeWorkspaceId !== 'string' || !beforeWorkspaceId)
      )
        return invalidInput()
      const input: ReorderMergeQueue = { beforeWorkspaceId }
      return { kind: 'reorder', ...input }
    }
    case 'merge': {
      const { ahead } = body
      if (
        typeof ahead !== 'number' ||
        !Number.isSafeInteger(ahead) ||
        ahead < 0
      )
        return invalidInput()
      const input: RequestQueueMerge = { ahead }
      return { kind: 'merge', ...input }
    }
    default:
      return invalidInput()
  }
}

export async function writeMergeQueueFromTool(
  request: Request,
  url: URL,
  db: D1Database,
  caller: CallingWorkspace,
  services: AgentToolServices,
  origin: string,
): Promise<Response | null> {
  const match = url.pathname.match(MERGE_QUEUE_WRITE)
  if (!match) return null
  const { sender } = await requireCallingToolTurn(
    db,
    caller,
    request.headers.get(TOOL_TURN_HEADER),
    services,
  )
  const workspaceId = target(match[1], caller)
  const workspace = await readMergeWorkspace(
    db,
    caller.orgId,
    workspaceId,
    sender.id,
  )
  const action = await readAction(request, match[2])
  const scope = {
    orgId: caller.orgId,
    githubRepositoryId: workspace.repositoryId,
  }
  await services.changeMergeQueue(scope, workspaceId, sender.id, action)
  return Response.json(await readToolMergeQueue(db, scope, origin), {
    status: action.kind === 'merge' ? 202 : 200,
  })
}
