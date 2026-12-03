import type { WorkspaceTargetChanged } from '../../src/shared/chat-events'
import type { ChatTransaction } from './chat-transaction'

export type TargetChangeNote = Omit<WorkspaceTargetChanged, 'sessionId'>

export interface TargetNotePublication {
  after: number
  through: number
}

/** Closed sessions keep the same record of a target change as open sessions. */
export async function emitTargetChangeNotes(
  view: Pick<ChatTransaction, 'emit' | 'eventNumber' | 'sessions'>,
  note: TargetChangeNote,
): Promise<TargetNotePublication | undefined> {
  const after = view.eventNumber
  for (const session of await view.sessions()) {
    await view.emit({ ...note, sessionId: session.id })
  }
  const through = view.eventNumber
  if (through > after) return { after, through }
}
