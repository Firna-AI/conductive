import type { WorkspaceEventEnvelope } from '../chat/workspace-events'
import type { TargetNotePublication } from '../chat/target-change-notes'
import type { GitHubSnapshot, GitHubUpdate } from './contracts'

type GitHubEnvelopeIdentity = Pick<
  WorkspaceEventEnvelope,
  'workspaceId' | 'eventNumber' | 'occurredAt'
>

export interface GitHubDeliveryReceipt {
  snapshot: GitHubSnapshot
  envelope: GitHubEnvelopeIdentity | null
  targetNotes?: TargetNotePublication
}

export function githubUpdated(snapshot: GitHubSnapshot): GitHubUpdate {
  return {
    type: 'github.updated',
    banner: snapshot.banner,
    checks: snapshot.checks,
  }
}
