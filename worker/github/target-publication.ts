import type { TargetChangeNote } from '../chat/target-change-notes'
import { applyWorkspaceTarget, type WorkspaceTargetChange } from './base-data'
import type { GitHubSnapshot, GitHubStateTransaction } from './contracts'
import type { WorkspaceGitHubState } from './workspace-state'

export const TARGET_PUBLICATION_KEY = 'github:target-publication'

type Change = (
  work: (view: GitHubStateTransaction) => Promise<void>,
) => Promise<void>

export interface TargetPublication {
  move: WorkspaceTargetChange
  note: TargetChangeNote
  github?: { snapshot: GitHubSnapshot; deliveryId?: string }
}

const retryId = (noteId: string) => `target-change:${noteId}`

/** Keep the intent before the guard. A retry checks whether D1 took the write. */
export async function writeTargetWithNote(
  db: D1Database,
  state: WorkspaceGitHubState,
  change: Change,
  move: WorkspaceTargetChange,
  source: TargetChangeNote['source'],
): Promise<TargetPublication | null> {
  const note: TargetChangeNote = {
    type: 'workspace.target-changed',
    noteId: crypto.randomUUID(),
    baseBranch: move.change.to,
    source,
  }
  const publication = { move, note }
  await state.scheduleRefresh(
    { workspace: move.binding, signal: {} },
    30_000,
    retryId(note.noteId),
  )
  await change((view) => view.put(TARGET_PUBLICATION_KEY, publication))
  const memberId = source.kind === 'call' ? source.member.id : null
  if (await applyWorkspaceTarget(db, move, memberId)) return publication
  await change((view) => discardTargetPublication(view, publication))
  return null
}

export async function discardTargetPublication(
  view: GitHubStateTransaction,
  publication: TargetPublication,
): Promise<void> {
  await view.delete(TARGET_PUBLICATION_KEY)
  await view.delete(`github-refresh:${retryId(publication.note.noteId)}`)
}

/** Save all session notes before retiring the pending publication. */
export async function commitTargetPublication(
  view: GitHubStateTransaction,
  publication: TargetPublication,
) {
  const range = await view.targetChanged(publication.note)
  await discardTargetPublication(view, publication)
  return range
}
