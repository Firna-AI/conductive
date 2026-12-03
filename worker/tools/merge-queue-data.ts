import type { AgentListMergeQueuesRequest } from '../../src/shared/generated/AgentListMergeQueuesRequest'
import type { AgentListMergeQueuesResponse } from '../../src/shared/generated/AgentListMergeQueuesResponse'
import type { AgentMergeQueueEntry } from '../../src/shared/generated/AgentMergeQueueEntry'
import type { AgentMergeQueueResponse } from '../../src/shared/generated/AgentMergeQueueResponse'
import type { AgentMergeQueueWorkspace } from '../../src/shared/generated/AgentMergeQueueWorkspace'
import { workspaceLink } from '../data/workspace-link'
import { workspaceNameColumn } from '../data/workspace-name'
import {
  queueId,
  type QueueEntry,
  type QueueScope,
} from '../merge-queue/contracts'
import { queueMissing } from '../merge-queue/errors'
import { removalPlan } from '../merge-queue/order'

type StoredEntry = Pick<
  QueueEntry,
  | 'workspaceId'
  | 'branch'
  | 'place'
  | 'unitId'
  | 'state'
  | 'pullNumber'
  | 'wait'
  | 'memberBase'
  | 'githubBase'
> &
  Pick<AgentMergeQueueWorkspace, 'name' | 'number'> & {
    blockedByPullNumber: number | null
    live: number
  }

type QueueRow = {
  repositoryId: string
  fullName: string
  defaultBranch: string
  trunk: string
} & (StoredEntry | { workspaceId: null })

type QueueFilter = AgentListMergeQueuesRequest & { queueId?: string }

async function queueRows(db: D1Database, orgId: string, filter: QueueFilter) {
  const { results } = await db
    .prepare(
      `SELECT r.id AS repositoryId, r.full_name AS fullName,
        r.default_branch AS defaultBranch, q.trunk,
        w.id AS workspaceId, e.branch, e.place, e.unit_id AS unitId,
        e.state, e.pull_number AS pullNumber, e.wait_reason AS wait,
        e.blocking_pull_number AS blockedByPullNumber,
        e.member_base AS memberBase, e.github_base AS githubBase,
        w.number, ${workspaceNameColumn('w')},
        (w.repository_id = q.repository_id AND w.branch = e.branch
          AND w.archived_at IS NULL AND w.state != 'archived') AS live
      FROM merge_queues q
      JOIN orgs o ON o.id = q.org_id AND o.deleted_at IS NULL AND o.suspended_at IS NULL
      JOIN repositories r ON r.id = q.repository_id AND r.org_id = q.org_id
      LEFT JOIN merge_queue_entries e ON e.queue_id = q.id
      LEFT JOIN workspaces w ON w.id = e.workspace_id AND w.org_id = q.org_id
      WHERE q.org_id = ?1 AND (?2 IS NULL OR q.repository_id = ?2)
        AND (?3 IS NULL OR q.id = ?3)
      ORDER BY r.id, e.place, e.workspace_id`,
    )
    .bind(orgId, filter.repositoryId ?? null, filter.queueId ?? null)
    .all<QueueRow>()
  return results
}

function entryReply(
  entries: StoredEntry[],
  entry: StoredEntry,
  index: number,
  trunk: string,
  orgId: string,
  origin: string,
): AgentMergeQueueEntry {
  const { workspaceId, number, name, branch, wait, blockedByPullNumber } = entry
  const { base, above } = removalPlan(entries, entry, trunk)
  return {
    place: index + 1,
    unitId: entry.unitId,
    state: entry.state,
    pullNumber: entry.pullNumber,
    workspace: {
      id: workspaceId,
      number,
      name,
      branch,
      link: workspaceLink(origin, orgId, workspaceId),
    },
    ...(wait !== null && { wait }),
    ...(blockedByPullNumber !== null && { blockedByPullNumber }),
    removal: {
      base,
      above: above.map(({ workspaceId, pullNumber }) => ({
        workspaceId,
        pullNumber,
      })),
    },
  }
}

async function readQueues(
  db: D1Database,
  orgId: string,
  origin: string,
  filter: QueueFilter,
): Promise<AgentMergeQueueResponse[]> {
  const rows = await queueRows(db, orgId, filter)
  const queues = new Map<string, { header: QueueRow; entries: StoredEntry[] }>()
  for (const row of rows) {
    let queue = queues.get(row.repositoryId)
    if (!queue) {
      queue = { header: row, entries: [] }
      queues.set(row.repositoryId, queue)
    }
    if (row.workspaceId !== null) queue.entries.push(row)
  }
  return Array.from(queues.values(), ({ header, entries }) => ({
    repository: {
      id: header.repositoryId,
      fullName: header.fullName,
      defaultBranch: header.defaultBranch,
    },
    entries: entries
      .filter(({ live }) => live === 1)
      .map((entry, index) =>
        entryReply(entries, entry, index, header.trunk, orgId, origin),
      ),
  }))
}

export async function listToolMergeQueues(
  db: D1Database,
  orgId: string,
  origin: string,
  input: AgentListMergeQueuesRequest,
): Promise<AgentListMergeQueuesResponse> {
  const queues = await readQueues(db, orgId, origin, input)
  return { queues: queues.filter(({ entries }) => entries.length > 0) }
}

export async function readToolMergeQueue(
  db: D1Database,
  scope: QueueScope,
  origin: string,
): Promise<AgentMergeQueueResponse> {
  const [queue] = await readQueues(db, scope.orgId, origin, {
    queueId: queueId(scope),
  })
  if (!queue) throw queueMissing()
  return queue
}
