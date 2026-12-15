import type { Workspace } from './generated/Workspace'
import type { Timestamp } from './generated/Timestamp'
import type { WorkspaceStart } from './generated/WorkspaceStart'
import type { ChatEvent } from './chat-events'
import type { FileEvent } from './files'
import type { GitHubBanner, GitHubChecksResponse } from './github'
import type { PortsUpdated } from './ports'
import type { SkillsUpdated } from './generated/SkillsUpdated'
import type { SecretWorkspaceEvent } from './secret-requests'
import type { TerminalEntry } from './terminal'
import { workspacePath, type WorkspaceResponse } from './workspaces'

/**
 * The check frame that a tab sends on its event socket, and the answer of
 * the workspace. A tab that asks with the query parameter
 * `EVENT_SOCKET_CHECKS` also gets one answer before its history, so it
 * knows that the workspace answers checks.
 */
export const EVENT_SOCKET_PING = '{"type":"browser.ping"}'
export const EVENT_SOCKET_PONG = '{"type":"browser.pong"}'
export const EVENT_SOCKET_CHECKS = 'checks'

/**
 * The event socket path of a workspace after an event number. `forms`
 * asks for changes deltas. `checks` asks the workspace to answer the
 * connection checks of the tab.
 */
export function workspaceEventsPath(
  orgId: string,
  workspaceId: string,
  afterEventNumber = 0,
  options: { checks?: boolean } = {},
): string {
  const query = new URLSearchParams({
    after: String(afterEventNumber),
    forms: 'changes.changed',
  })
  if (options.checks) query.set(EVENT_SOCKET_CHECKS, '1')
  return `${workspacePath(orgId, workspaceId)}/events?${query}`
}
export function chatHistoryPath(
  orgId: string,
  workspaceId: string,
  sessionId: string,
  beforeEventNumber?: number,
  throughEventNumber?: number,
): string {
  const query = new URLSearchParams({ sessionId })
  if (beforeEventNumber !== undefined)
    query.set('before', String(beforeEventNumber))
  if (throughEventNumber !== undefined)
    query.set('through', String(throughEventNumber))
  return `${workspacePath(orgId, workspaceId)}/history?${query}`
}

export type WorkspaceEvent =
  | ChatEvent
  | SecretWorkspaceEvent
  | FileEvent
  | PortsUpdated
  | SkillsUpdated
  | {
      type: 'workspace.updated'
      workspace: Workspace
      error?: Pick<
        NonNullable<WorkspaceResponse['error']>,
        'code' | 'message'
      > | null
    }
  | { type: 'workspace.title'; name: string }
  | { type: 'start.updated'; start: WorkspaceStart }
  | {
      type: 'github.updated'
      banner: GitHubBanner
      checks: GitHubChecksResponse
    }
  | { type: 'preview.revoked'; previewId: string }
  | {
      type: 'terminals.updated'
      terminals: readonly TerminalEntry[]
      /**
       * Whether the terminal service opens several shells, after a Restart
       * that changed it. Older events and other changes leave it out.
       */
      several?: boolean
    }

/** The workspace assigns contiguous event numbers, starting at 1. */
export interface WorkspaceEventEnvelope {
  workspaceId: string
  eventNumber: number
  occurredAt: Timestamp
  event: WorkspaceEvent
  /** Only the workspace marks an agent event whose turn already ended. */
  late?: true
}

interface ChatHistoryPage {
  events: readonly WorkspaceEventEnvelope[]
  /** All pages together hold the state through this fixed snapshot number. */
  throughEventNumber: number
}

export type ChatHistoryResponse = ChatHistoryPage &
  (
    | { hasMore: true; nextAfterEventNumber: number }
    | { hasMore?: never; nextAfterEventNumber?: never }
  )

export type NewestChatHistoryResponse = ChatHistoryPage & {
  nextAfterEventNumber?: never
} & (
    | { hasMore: true; nextBeforeEventNumber: number }
    | { hasMore?: never; nextBeforeEventNumber?: never }
  )

export type WorkspaceSocketMessage =
  | { type: 'history'; history: ChatHistoryResponse }
  | { type: 'event'; envelope: WorkspaceEventEnvelope }
