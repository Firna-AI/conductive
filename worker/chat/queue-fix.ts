import { restackPrompt } from '../../src/ui/components/workspace/barCopy'
import type { User } from '../../src/shared/api'
import type { Agent } from '../../src/shared/generated/Agent'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import type { MergeQueueBranchLabel } from '../../src/shared/generated/MergeQueueBranchLabel'
import type { SessionLogin } from '../../src/shared/generated/SessionLogin'
import { queueId } from '../merge-queue/contracts'
import { queueChanged } from '../merge-queue/errors'
import type { RestackChoice } from '../merge-queue/fix-choice'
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
  /**
   * The model of the new session, before `normalizeChoice`, and whether
   * the queuer saved it.
   */
  choice(): Promise<RestackChoice>
  /** The favourites of the queuer, in order, whose models the list holds. */
  favourites(): Promise<readonly AgentChoice[]>
  /** The masked label of the new base for the prompt. */
  baseLabel(): Promise<MergeQueueBranchLabel>
}

/** The model of the new session, and the login that it runs on. */
interface RestackModel {
  choice: AgentChoice
  login: SessionLogin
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
 * The model of `reads.choice` and the default login of the queuer for its
 * agent. Without that login, a choice that the queuer saved gives null, so
 * the queue keeps the choice of the queuer. The app default instead gives
 * way to the first favourite of `reads.favourites` whose agent has a
 * login, with fast mode off, because the queuer did not choose that model.
 */
async function restackModel(
  user: User,
  reads: QueueFixReads,
  dependencies: ChatDependencies,
): Promise<RestackModel | null> {
  const preferred = await reads.choice()
  const choice = dependencies.normalizeChoice(preferred.choice)
  const login = async (agent: Agent) =>
    (await SessionLogins.resolve(dependencies, user.id, agent))?.owner ?? null
  const owner = await login(choice.agent)
  if (owner) return { choice, login: owner }
  if (preferred.saved) return null
  // Each agent in the set has no login, because a found login returns.
  const checked = new Set<Agent>([choice.agent])
  for (const favourite of await reads.favourites()) {
    if (checked.has(favourite.agent)) continue
    checked.add(favourite.agent)
    const fallback = await login(favourite.agent)
    if (fallback)
      return { choice: { ...favourite, fast: false }, login: fallback }
  }
  return null
}

/**
 * Each restack turn starts a new session of the queuer, titled
 * `Restack #<number>`, with the model and the login of `restackModel`. The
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
  const model = await restackModel(user, reads, dependencies)
  if (!model) return { kind: 'waiting', wait: 'agent-login' }
  const label = restack.sync ? undefined : await reads.baseLabel()
  return operation.change(async (transaction) => {
    if (await turnRuns(transaction)) return activeTurn
    const sender = await reads.sender()
    // The title stops the automatic title of the fixed prompt. The first
    // update of the session holds it, so no tab shows the session untitled.
    const session = await createSession(
      transaction,
      model.choice,
      dependencies.randomId(),
      sender,
      dependencies,
      null,
      model.login,
      undefined,
      `Restack #${entry.pullNumber}`,
    )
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
