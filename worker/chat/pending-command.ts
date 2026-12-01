import type { RunnerChangeModel } from '../../src/shared/generated/RunnerChangeModel'
import type { RunnerInterrupt } from '../../src/shared/generated/RunnerInterrupt'
import type { RunnerNotice } from '../../src/shared/generated/RunnerNotice'
import type { StoredAttachment, StoredTurn } from './types'

/** Credentials enter only the live command, after this record is read. */
export type PendingCommand =
  | {
      type: 'turn' | 'message'
      commandId: string
      sessionId: string
      turnId: string
      messageId: string
      sessionWatchId?: string
      scheduledWakeUpId?: string
      wakeUp?: true
      attachments: readonly StoredAttachment[]
    }
  | RunnerInterrupt
  | RunnerChangeModel
  /** A notice keeps only note IDs. Dispatch reads the words from history. */
  | (Omit<RunnerNotice, 'notices'> & { noticeIds: readonly string[] })

export function isScheduledWakeUp(
  command: PendingMessageCommand,
): command is PendingMessageCommand & { scheduledWakeUpId: string } {
  return command.scheduledWakeUpId !== undefined
}

export type PendingMessageCommand = Extract<
  PendingCommand,
  { messageId: string }
>

export function turnMessageCommands(
  pending: readonly PendingCommand[],
  turn: StoredTurn,
): Map<string, PendingMessageCommand> {
  const messages = new Map<string, PendingMessageCommand>()
  for (const command of pending)
    if ('messageId' in command && command.turnId === turn.id)
      messages.set(command.messageId, command)
  return messages
}
