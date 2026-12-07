import type { TargetChangeNote } from '../chat/target-change-notes'
import { HttpError, warnUnexpectedError } from '../http'
import { saveWorkspaceTargetChange } from '../lifecycle/base-change-job'
import { applyWorkspaceTarget, type WorkspaceTargetChange } from './base-data'
import type {
  GitHubStatePort,
  GitHubStateTransaction,
  GitHubWorkspace,
} from './contracts'
import type { WorkspaceGitHubState } from './workspace-state'

/** @internal Exported for tests. */
export const TARGET_PUBLICATION_KEY = 'github:target-publication'

type Change = (
  work: (view: GitHubStateTransaction) => Promise<void>,
) => Promise<void>

interface TargetPublication {
  move: WorkspaceTargetChange
  note: TargetChangeNote
}

const retryId = (noteId: string) => `target-change:${noteId}`

/** Keep the intent before the guard. A retry checks whether D1 took the write. */
export async function writeTargetWithNote(
  db: D1Database,
  state: WorkspaceGitHubState,
  change: Change,
  move: WorkspaceTargetChange,
  source: TargetChangeNote['source'],
  now: () => number,
): Promise<boolean> {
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
  if (!(await applyWorkspaceTarget(db, move, memberId))) {
    await change((view) => discardTargetPublication(view, publication))
    return false
  }
  await change((view) =>
    finishTargetPublication(view, publication, now()),
  ).catch((error: unknown) => {
    if (source.kind === 'call') throwTargetMoveSaveFailed(error)
    throw error
  })
  return true
}

export function throwTargetMoveSaveFailed(error: unknown): never {
  if (error instanceof HttpError) throw error
  warnUnexpectedError(error)
  throw new HttpError(
    500,
    'workspace_target_move_save_failed',
    'The target is stored. Try the same target again to move the cloud computer.',
  )
}

/** Finish a guarded write that reached D1 before its chat transaction committed. */
export async function recoverTargetPublication(
  port: GitHubStatePort,
  readWorkspace: () => Promise<GitHubWorkspace>,
  now: () => number,
): Promise<void> {
  const pending = await port.read<TargetPublication>(TARGET_PUBLICATION_KEY)
  if (!pending) return
  const { binding, target } = pending.move
  let current: GitHubWorkspace
  await port.run(
    async () => {
      current = await readWorkspace()
    },
    (operation) =>
      operation.transaction(async (view) => {
        if (
          (current.baseBranch ?? null) !== target ||
          current.branch !== binding.branch ||
          current.repositoryId !== binding.repositoryId ||
          current.installationId !== binding.installationId ||
          current.fullName !== binding.fullName
        ) {
          await discardTargetPublication(view, pending)
          return
        }
        await finishTargetPublication(view, pending, now())
      }),
  )
}

async function discardTargetPublication(
  view: GitHubStateTransaction,
  publication: TargetPublication,
): Promise<void> {
  await view.delete(TARGET_PUBLICATION_KEY)
  await view.delete(`github-refresh:${retryId(publication.note.noteId)}`)
}

async function finishTargetPublication(
  view: GitHubStateTransaction,
  publication: TargetPublication,
  now: number,
): Promise<void> {
  await saveWorkspaceTargetChange(view, publication.move, now)
  await view.targetChanged(publication.note)
  await discardTargetPublication(view, publication)
}
