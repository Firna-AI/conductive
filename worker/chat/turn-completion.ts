import type { Session } from '../../src/shared/generated/Session'

import { continueUnanswered } from './continuation'
import { firstStopRequester } from './stop-request'
import type { ChatTransaction } from './store'
import type { StoredTurn } from './types'
import { readySessionWatches } from './session-watch-end'

type TurnEnd =
  | { state: 'stopped'; local?: { keepQueued: boolean } }
  | {
      state: 'failed'
      retryMessageId?: string
      error?: { code: string; message: string }
    }
  | { state: 'finished' }

/** Commit an end and advance the session and its waiting turns together. */
export class TurnCompletion {
  private readonly transaction: ChatTransaction
  private readonly session: Session
  private readonly randomId: () => string

  constructor(
    transaction: ChatTransaction,
    session: Session,
    randomId: () => string = () => crypto.randomUUID(),
  ) {
    this.transaction = transaction
    this.session = session
    this.randomId = randomId
  }

  async finish(
    turn: StoredTurn,
    end: TurnEnd,
    occurredAt = this.transaction.now,
  ): Promise<void> {
    const noStopRequest = await firstStopRequester(this.transaction, turn).then(
      (requester) => requester === undefined,
      () => false,
    )
    turn.started ??= turn.state === 'running' || turn.state === 'stopping'
    const leaveOpen = !turn.closeAfterStop && this.session.closedAt === null
    const keepWakeUps = leaveOpen && noStopRequest
    const localStop = end.state === 'stopped' ? end.local : undefined
    const keepUnanswered =
      (end.state === 'finished' && !turn.loginFailure) ||
      (turn.refusedWakeUp && noStopRequest)
    const keepOtherInput = keepUnanswered
      ? 'unanswered'
      : localStop?.keepQueued
        ? 'queued'
        : 'none'
    const pending = await this.transaction.pending()
    const moved =
      leaveOpen && (keepWakeUps || keepOtherInput !== 'none')
        ? await continueUnanswered(
            this.transaction,
            turn,
            pending,
            this.randomId,
            {
              messages: keepOtherInput,
              scheduledWakeUps: keepWakeUps,
            },
          )
        : []
    if (localStop && !turn.loginFailure) {
      const movedIds = new Set(moved)
      await this.transaction.emit(
        {
          type: 'turn.completed',
          sessionId: this.session.id,
          turnId: turn.id,
          state: 'stopped',
          durationMs: 0,
          files: [],
          omittedFileCount: 0,
          userMessageIds: turn.messageIds.filter((id) => !movedIds.has(id)),
        },
        occurredAt,
      )
    }
    if (turn.loginFailure) {
      const retryMessageId = turn.messageIds[0]
      const error = { code: 'agent_login_required', message: turn.loginFailure }
      await this.transaction.emit({
        type: 'turn.failed',
        sessionId: this.session.id,
        turnId: turn.id,
        error,
        retryMessageId,
        durationMs: Math.max(
          0,
          this.transaction.now - (turn.startedAt ?? this.transaction.now),
        ),
      })
      end = { state: 'failed', retryMessageId, error }
      delete turn.loginFailure
    }
    delete turn.refusedWakeUp
    const following = turn.nextTurnId ?? null
    turn.state = end.state
    if (end.state === 'failed') turn.error = end.error
    turn.nextTurnId = null
    for (const command of pending) {
      if ('turnId' in command && command.turnId === turn.id)
        await this.transaction.removeCommand(command.commandId)
    }
    await this.transaction.capabilityNotes.release(turn.sessionId, turn.id)
    await this.transaction.saveTurn(turn)
    await this.transaction.queueFixes.end(
      turn,
      end.state,
      occurredAt,
      this.transaction.now,
    )
    await readySessionWatches(this.transaction, turn)
    if (this.session.activeTurnId === turn.id) {
      this.session.retryMessageId =
        end.state === 'failed' &&
        (await this.transaction.newestTurn(this.session.id)) === turn.id
          ? (end.retryMessageId ?? null)
          : null
      this.session.activeTurnId = turn.closeAfterStop ? null : following
      if (turn.closeAfterStop) {
        this.session.closedAt = this.transaction.now
        await this.cancelWaiting(following)
      }
    } else {
      await this.unlink(turn.id, following)
    }
    await this.saveSession()
    this.transaction.endedTurns.push({
      turnId: turn.id,
      occurredAt,
      ...(noStopRequest ? { stateWithoutStop: end.state } : {}),
    })
  }

  stopped(
    turn: StoredTurn,
    keepQueued = false,
    occurredAt = this.transaction.now,
  ): Promise<void> {
    return this.finish(
      turn,
      { state: 'stopped', local: { keepQueued } },
      occurredAt,
    )
  }

  private async cancelWaiting(turnId: string | null): Promise<void> {
    while (turnId) {
      const waiting = await this.transaction.turn(turnId)
      if (!waiting) return
      turnId = waiting.nextTurnId ?? null
      if (waiting.state === 'queued') await this.stopped(waiting)
    }
  }

  private async unlink(
    turnId: string,
    following: string | null,
  ): Promise<void> {
    let currentId = this.session.activeTurnId
    while (currentId) {
      const current = await this.transaction.turn(currentId)
      if (!current) return
      if (current.nextTurnId === turnId) {
        current.nextTurnId = following
        await this.transaction.saveTurn(current)
        return
      }
      currentId = current.nextTurnId ?? null
    }
  }

  async saveSession(): Promise<void> {
    await this.transaction.saveSession(this.session)
    await this.transaction.emit({
      type: 'session.updated',
      session: this.session,
    })
  }
}
