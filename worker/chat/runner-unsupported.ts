import type { ChatStore } from './store'
import { TurnCompletion } from './turn-completion'
import type { ChatDependencies } from './types'
import type { WorkspaceEventEnvelope } from './workspace-events'

export const unsupportedRunnerReason =
  'This cloud computer can no longer run agents. Ask an admin to build the org image again. Then start a new workspace.'

export async function failUnsupportedRunner(
  store: ChatStore,
  dependencies: ChatDependencies,
  publish: (events: readonly WorkspaceEventEnvelope[]) => void,
  workspaceId: string,
): Promise<void> {
  await store.change(
    workspaceId,
    async (transaction) => {
      for (const session of await transaction.sessions()) {
        const completion = new TurnCompletion(
          transaction,
          session,
          dependencies.randomId,
        )
        let turn = session.activeTurnId
          ? await transaction.turn(session.activeTurnId)
          : undefined
        while (turn && ['queued', 'running', 'stopping'].includes(turn.state)) {
          const nextTurnId = turn.nextTurnId
          const error = {
            code: 'runner_protocol_unsupported',
            message: unsupportedRunnerReason,
          }
          const retryMessageId = turn.messageIds[0] ?? ''
          await transaction.emit({
            type: 'turn.failed',
            sessionId: session.id,
            turnId: turn.id,
            error,
            retryMessageId,
            durationMs: Math.max(
              0,
              transaction.now - (turn.startedAt ?? transaction.now),
            ),
          })
          await completion.finish(turn, {
            state: 'failed',
            error,
            retryMessageId,
            runnerVersionRefused: true,
          })
          turn = nextTurnId ? await transaction.turn(nextTurnId) : undefined
        }
      }
    },
    publish,
  )
  await dependencies.runnerUnsupported(workspaceId, async (event, at) => {
    await store.change(
      workspaceId,
      (transaction) => transaction.emit(event, at),
      publish,
    )
  })
}
