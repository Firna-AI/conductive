import type { WorkspaceTargetChanged } from '../../src/shared/chat-events'
import type { ChatTransaction } from './chat-transaction'

export type TargetChangeNote = Omit<WorkspaceTargetChanged, 'sessionId'>

/** Closed sessions keep the same record of a target change as open sessions. */
export async function emitTargetChangeNotes(
  view: Pick<ChatTransaction, 'emit' | 'sessions'>,
  note: TargetChangeNote,
): Promise<void> {
  for (const session of await view.sessions()) {
    await view.emit({ ...note, sessionId: session.id })
  }
}
