import { restackPrompt } from '../../src/ui/components/workspace/barCopy'
import type { User } from '../../src/shared/api'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import type { MergeQueueBranchLabel } from '../../src/shared/generated/MergeQueueBranchLabel'
import { queueId } from '../merge-queue/contracts'
import { queueChanged } from '../merge-queue/errors'
import type {
  QueueFixAdmission,
  QueueFixRequest,
} from '../merge-queue/fix-contracts'
import { acceptMessage } from './messages'
import type { ChatOperation } from './operation'
import { SessionLogins } from './session-login'
import { createSession } from './sessions'
import type { ChatTransaction } from './store'
import type { ChatDependencies } from './types'

/** The reads of a restack admission that the chat storage does not hold. */
export interface QueueFixReads {
  /** Rechecks the live queue entry, and reads the queuer, who sends the turn. */
  sender(): Promise<User>
  /** The model of the new session, before `normalizeChoice`. */
  choice(): Promise<AgentChoice>
  /** The masked label of the new base for the prompt. */
  baseLabel(): Promise<MergeQueueBranchLabel>
}

const activeTurn = { kind: 'waiting', wait: 'active-turn' } as const

/** Two agents on one branch at once clash in the same working copy. */
async function turnRuns(view: ChatTransaction): Promise<boolean> {
  return (await view.sessions()).some(
    (session) => session.activeTurnId !== null,
  )
}

async function accepted(
  view: ChatTransaction,
  messageId: string,
): Promise<QueueFixAdmission> {
  const turnId = await view.messageTurn(messageId)
  const turn = turnId ? await view.turn(turnId) : undefined
  if (!turn) throw queueChanged()
  return { kind: 'accepted', turnId: turn.id, queued: turn.state === 'queued' }
}

/**
 * Each restack turn starts a new session of the queuer, with the model of
 * `reads.choice` and the default login of the queuer for its agent. The
 * receipt of the message ID makes a repeat return the same turn. The
 * caller holds the workspace sequence through the admission.
 */
export async function acceptQueueFix(
  operation: ChatOperation,
  fix: QueueFixRequest,
  reads: QueueFixReads,
  dependencies: ChatDependencies,
): Promise<QueueFixAdmission> {
  const { messageId, scope, entry, restack } = fix
  const user = await reads.sender()
  const receipt = await operation.read((view) =>
    view.queueFixes.receipt(messageId),
  )
  if (receipt) {
    if (queueId(receipt) !== queueId(scope)) throw queueChanged()
    return operation.read((view) => accepted(view, messageId))
  }
  if (await operation.read(turnRuns)) return activeTurn
  const choice = dependencies.normalizeChoice(await reads.choice())
  const resolved = await SessionLogins.resolve(
    dependencies,
    user.id,
    choice.agent,
  )
  if (!resolved) return { kind: 'waiting', wait: 'agent-login' }
  const label = restack.sync ? undefined : await reads.baseLabel()
  return operation.change(async (transaction) => {
    if (await turnRuns(transaction)) return activeTurn
    const sender = await reads.sender()
    const session = await createSession(
      transaction,
      choice,
      dependencies.randomId(),
      sender,
      dependencies,
      null,
      resolved.owner,
    )
    // The title stops the automatic title of the fixed prompt.
    session.title = `Restack #${entry.pullNumber}`
    await transaction.saveSession(session)
    await transaction.emit({ type: 'session.updated', session })
    await acceptMessage(
      transaction,
      session.id,
      {
        id: messageId,
        text: restackPrompt({
          number: entry.pullNumber,
          baseHead: restack.baseHead,
          basePullNumber: restack.basePullNumber,
          oldBase: restack.oldBase,
          sync: restack.sync,
          label,
        }),
        choice: session.choice,
        attachmentIds: [],
      },
      sender,
      { attachments: [], paths: [] },
      dependencies.randomId,
      dependencies.readAutomaticTitleWorkspace,
    )
    await transaction.queueFixes.saveReceipt(messageId, scope)
    return accepted(transaction, messageId)
  })
}
