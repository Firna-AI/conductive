import type { Session } from '../../src/shared/generated/Session'

import { continueUnanswered } from './continuation'
import { turnMessageCommands } from './pending-command'
import { readySessionWatches } from './session-watch-end'
import { unansweredWakeUps } from './session-wake-up-answers'
import type { FiredWakeUpDelivery } from './session-wake-up-records'
import { firstStopRequester } from './stop-request'
import type { ChatTransaction } from './store'
import type { StoredTurn } from './types'

type TurnEnd =
  | {
      state: 'stopped'
      local?: {
        keepQueued: boolean
        waitForRunnerEnd?: true
        confirmedComputerStop?: boolean
      }
      emptyQueuedTurn?: { previousTurnId?: string }
    }
  | {
      state: 'failed'
      retryMessageId?: string
      error?: { code: string; message: string }
      interrupt?: true
      runnerVersionRefused?: true
    }
  | { state: 'finished' }

export async function removeTurnInterrupts(
  view: ChatTransaction,
  turn: StoredTurn,
) {
  for (const command of await view.pending())
    if (command.type === 'interrupt' && command.turnId === turn.id)
      await view.removeCommand(command.commandId)
}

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
    const versionRefused = end.state === 'failed' && end.runnerVersionRefused
    const keepWakeUps = leaveOpen && noStopRequest && !versionRefused
    const localStop = end.state === 'stopped' ? end.local : undefined
    const keepUnanswered =
      (end.state === 'finished' && !turn.loginFailure) ||
      (turn.refusedWakeUp && noStopRequest && !versionRefused)
    const keepOtherInput = keepUnanswered
      ? 'unanswered'
      : localStop?.keepQueued
        ? 'queued'
        : 'none'
    const pending = await this.transaction.pending()
    const commands = turnMessageCommands(pending, turn)
    const scheduled = keepWakeUps
      ? await unansweredWakeUps(
          this.transaction,
          turn,
          end.state === 'failed' || turn.loginFailure ? 'joined' : 'all',
        )
      : new Map<string, FiredWakeUpDelivery>()
    const interruptId =
      (end.state === 'failed' && end.interrupt) ||
      (localStop?.waitForRunnerEnd && scheduled.size)
        ? this.randomId()
        : undefined
    const moved =
      leaveOpen && (scheduled.size || keepOtherInput !== 'none')
        ? await continueUnanswered(
            this.transaction,
            turn,
            commands,
            this.randomId,
            {
              messages: keepOtherInput,
              scheduledWakeUps: scheduled,
              waitForRunnerEnd: interruptId,
            },
          )
        : []
    if (localStop?.confirmedComputerStop) {
      const deliveries = moved.flatMap((id) => {
        const wake = scheduled.get(id)
        return wake ? [wake.delivery] : []
      })
      await this.transaction.wakeUps.restoreResumes(
        deliveries,
        this.transaction.now,
      )
    }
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
    if (versionRefused) {
      for (const wake of (
        await this.transaction.wakeUps.firedForMessages(turn.messageIds)
      ).values())
        if (!wake.answered)
          await this.transaction.wakeUps.endDelivery(wake.delivery)
      if (turn.waitForRunnerEnd)
        await this.transaction.removeCommand(turn.waitForRunnerEnd)
      delete turn.loginFailure
    } else if (turn.loginFailure) {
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
    if (interruptId)
      await this.transaction.saveCommand({
        type: 'interrupt',
        commandId: interruptId,
        sessionId: turn.sessionId,
        turnId: turn.id,
      })
    await this.transaction.capabilityNotes.release(turn.sessionId, turn.id)
    await this.transaction.saveTurn(turn)
    await this.transaction.queueFixes.end(
      turn,
      end.state,
      occurredAt,
      this.transaction.now,
    )
    await readySessionWatches(this.transaction, turn)
    let preceding: string | undefined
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
      preceding = await this.unlink(turn.id, following)
    }
    if (end.state === 'stopped' && end.emptyQueuedTurn) {
      const newest = preceding ?? end.emptyQueuedTurn.previousTurnId
      if (
        newest &&
        (await this.transaction.newestTurn(this.session.id)) === turn.id
      )
        await this.transaction.saveNewestTurn(this.session.id, newest)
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
  ): Promise<string | undefined> {
    let currentId = this.session.activeTurnId
    while (currentId) {
      const current = await this.transaction.turn(currentId)
      if (!current) return
      if (current.nextTurnId === turnId) {
        current.nextTurnId = following
        await this.transaction.saveTurn(current)
        return current.id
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
