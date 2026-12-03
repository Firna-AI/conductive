import type { WorkspaceEventEnvelope } from './workspace-events'
import { attachmentPath } from '../../src/shared/attachment-paths'
import { HttpError } from '../http'
import { attachmentCopyKey, attachmentNotFound } from './attachment-record'
import { AttachmentMissing } from './attachment-missing'
import {
  ATTACHMENT_COPY_FAILED_MESSAGE,
  warnAttachmentCopyFailed,
} from './attachment-transfer-failure'
import { commandDispatchState, type DispatchState } from './ordered-dispatch'
import { hash } from '../security/crypto'
import type { ChatStore } from './store'
import { TurnCompletion } from './turn-completion'
import type {
  ActiveRunner,
  ChatDependencies,
  PreparedMessageCommand,
} from './types'
import type { PendingCommand } from './pending-command'

type MessageCommand = PreparedMessageCommand
interface Preparation {
  runner: ActiveRunner
  isCurrent: () => boolean
  ready: boolean
  sandboxId: string | null
}

async function hasCurrentPaths(command: MessageCommand): Promise<boolean> {
  for (const attachment of command.attachments) {
    const file = command.message.attachments.find(
      (file) => file.id === attachment.attachmentId,
    )
    if (!file || attachment.relativePath !== (await attachmentPath(file)))
      return false
  }
  return true
}

/** Message proofs share active file transfers on the same destination. */
export class AttachmentPreparation {
  private readonly transfers = new Map<string, Promise<string | null>>()
  private readonly pending = new Map<string, Preparation>()
  private readonly store: ChatStore
  private readonly dependencies: ChatDependencies
  private readonly publish: (events: readonly WorkspaceEventEnvelope[]) => void
  private readonly resume: () => Promise<void>
  constructor(
    store: ChatStore,
    dependencies: ChatDependencies,
    publish: (events: readonly WorkspaceEventEnvelope[]) => void,
    resume: () => Promise<void>,
  ) {
    this.store = store
    this.dependencies = dependencies
    this.publish = publish
    this.resume = resume
  }

  async check(
    active: ActiveRunner,
    command: MessageCommand,
    isCurrent: () => boolean,
  ): Promise<DispatchState> {
    if (command.attachments.length === 0) return 'send'
    const sandboxId = await this.dependencies.attachmentSandboxId(
      active.state.workspace.id,
      command.message.sender.id,
    )
    const key = await attachmentCopyKey(command.message.id, sandboxId)
    const previous = this.pending.get(key)
    if (previous) {
      previous.runner = active
      previous.isCurrent = isCurrent
      return previous.ready ? 'send' : 'wait'
    }
    // An old command path has no proof for the current file destination.
    if (
      sandboxId !== null &&
      (await hasCurrentPaths(command)) &&
      (await this.store.read(active.state.workspace.id, (view) =>
        view.attachmentCopy(command.message.id, sandboxId),
      ))
    )
      return 'send'
    const preparation: Preparation = {
      runner: active,
      isCurrent,
      ready: false,
      sandboxId,
    }
    this.pending.set(key, preparation)
    const work = Promise.resolve()
      .then(async () => {
        if (!(await hasCurrentPaths(command))) throw attachmentNotFound()
        const missing: string[] = []
        for (const attachment of command.attachments) {
          const transferKey = await hash(
            JSON.stringify([attachment.attachmentId, sandboxId]),
          )
          let transfer = this.transfers.get(transferKey)
          if (!transfer) {
            transfer = Promise.resolve()
              .then(() =>
                this.dependencies.prepareAttachments(
                  active.state.workspace.id,
                  command.message.sender.id,
                  command.message.id,
                  [attachment],
                  sandboxId,
                ),
              )
              .finally(() => this.transfers.delete(transferKey))
            this.transfers.set(transferKey, transfer)
          }
          try {
            await transfer
          } catch (error) {
            if (
              !(error instanceof HttpError) ||
              error.code !== 'attachment_missing'
            )
              throw error
            const file = command.message.attachments.find(
              (file) => file.id === attachment.attachmentId,
            )
            if (!file) throw error
            missing.push(file.name)
          }
        }
        if (missing.length > 0) throw new AttachmentMissing(missing)
      })
      .then(
        () =>
          this.store
            .run(async () => {
              if (this.pending.get(key) !== preparation) return false
              if (sandboxId !== null)
                await this.store.change(
                  active.state.workspace.id,
                  (view) =>
                    view.saveAttachmentCopy(command.message.id, sandboxId),
                  this.publish,
                )
              preparation.ready = true
              await this.resume()
              return true
            })
            .then(async (saved) => {
              if (saved)
                await this.dependencies.completeAttachments(
                  active.state.workspace.id,
                  command.attachments,
                  sandboxId,
                )
            }),
        (error: unknown) => {
          warnAttachmentCopyFailed(active.state.workspace.id, error)
          return this.store.run(async () => {
            if (this.pending.get(key) !== preparation) return
            this.pending.delete(key)
            const current = await this.currentCommand(preparation, command)
            if (current)
              await this.failTurn(active.state.workspace.id, current, error)
            await this.resume()
          })
        },
      )
    this.dependencies.waitUntil(
      work.catch((error: unknown) => {
        if (this.pending.get(key) === preparation) this.pending.delete(key)
        try {
          preparation.runner.peer.close()
        } catch {
          /* The connection already closed. */
        }
        throw error
      }),
    )
    return 'wait'
  }

  private async currentCommand(
    preparation: Preparation,
    original: MessageCommand,
  ): Promise<Extract<PendingCommand, { messageId: string }> | undefined> {
    const { runner, isCurrent, sandboxId } = preparation
    if (
      !isCurrent() ||
      sandboxId !==
        (await this.dependencies.attachmentSandboxId(
          runner.state.workspace.id,
          original.message.sender.id,
        ))
    )
      return undefined
    return this.store.read(runner.state.workspace.id, async (view) => {
      for (const command of await view.pending())
        if (
          (command.type === 'turn' || command.type === 'message') &&
          command.messageId === original.message.id &&
          !(await view.commandDelivered(command.commandId, runner.state.id)) &&
          (await commandDispatchState(view, command)) === 'send'
        )
          return command
      return undefined
    })
  }

  private async failTurn(
    workspaceId: string,
    outbound: Extract<PendingCommand, { messageId: string }>,
    error: unknown,
  ): Promise<void> {
    await this.store.change(
      workspaceId,
      async (view) => {
        const turn = await view.turn(outbound.turnId)
        if (!turn || (turn.state !== 'queued' && turn.state !== 'running'))
          return
        const session = await view.session(outbound.sessionId)
        if (!session || session.activeTurnId !== turn.id) return
        const running = turn.state === 'running'
        const failure =
          error instanceof HttpError
            ? { code: error.code, message: error.message }
            : {
                code: 'attachment_copy_failed',
                message: ATTACHMENT_COPY_FAILED_MESSAGE,
              }
        await view.emit({
          type: 'turn.failed',
          sessionId: session.id,
          turnId: turn.id,
          error: failure,
          retryMessageId: outbound.messageId,
          durationMs:
            turn.startedAt === undefined
              ? 0
              : Math.max(0, view.now - turn.startedAt),
        })
        await new TurnCompletion(view, session).finish(turn, {
          state: 'failed',
          randomId: this.dependencies.randomId,
          retryMessageId: outbound.messageId,
          error: failure,
        })
        if (running)
          await view.saveCommand({
            type: 'interrupt',
            commandId: this.dependencies.randomId(),
            sessionId: session.id,
            turnId: turn.id,
          })
      },
      this.publish,
    )
  }
}
