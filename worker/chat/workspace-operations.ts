import type { WorkspaceEvent, WorkspaceEventEnvelope } from './workspace-events'
import type { AppEnv } from '../env'
import type { FirstWorkspaceMessage } from '../lifecycle/workspace-runtime'
import {
  admitFirstMessage,
  firstMessageIdentity,
  requireFirstMessage,
} from './first-message'
import type { ChatStore } from './store'
import type { ChatDependencies } from './types'
import type {
  ChatWorkspaceSummary,
  ChatWorkspaceSummaryOptions,
} from './workspace-summary'
import { stopDispatchedTurns } from './workspace-stop'
import { manageToolSession } from './tool-session-management'
import type { ToolSessionManagement } from '../tools/services'
import type { ToolSessionAccess, ToolSessionWrite } from '../tools/services'
import { acceptToolSessionWrite } from './tool-session-write'
import { ChatOperation } from './operation'

interface WorkspaceOperationOptions {
  env: AppEnv
  store: ChatStore
  dependencies: ChatDependencies
  workspaceId(): string | null
  bind(id: string): void
  publish(events: readonly WorkspaceEventEnvelope[]): void
  closeRunner(workspaceId: string, memory?: boolean): Promise<void>
  closeRunnerAfterRestartFailure(): void
  flushRunner(): Promise<void>
}

export class WorkspaceOperations {
  private readonly options: WorkspaceOperationOptions
  constructor(options: WorkspaceOperationOptions) {
    this.options = options
  }

  writeTool(
    input: ToolSessionWrite,
    authorize: () => Promise<ToolSessionAccess>,
  ) {
    const { store, bind, publish, dependencies, env, flushRunner } =
      this.options
    bind(input.workspaceId)
    return store.run(async () => {
      const { user, workspace } = await authorize()
      const result = await acceptToolSessionWrite(
        new ChatOperation(store, input.workspaceId, dependencies, publish),
        input,
        user,
        env,
        dependencies,
      )
      await flushRunner()
      return { ...result, workspace }
    })
  }

  manageTool(
    input: ToolSessionManagement,
    origin: string,
    authorize: () => Promise<ToolSessionAccess>,
  ) {
    const { store, bind, publish, dependencies, flushRunner } = this.options
    bind(input.workspaceId)
    return store.run(async () => {
      const { workspace } = await authorize()
      const result = await manageToolSession(
        new ChatOperation(store, input.workspaceId, dependencies, publish),
        input,
        origin,
        dependencies.randomId,
      )
      await flushRunner()
      return { ...result, workspace }
    })
  }

  summary(workspaceId?: string, options?: ChatWorkspaceSummaryOptions) {
    const { store, bind, publish } = this.options
    return store.run(async () => {
      const id =
        workspaceId ?? this.options.workspaceId() ?? (await store.workspaceId())
      if (!id)
        return {
          throughEventNumber: 0,
          lastOutputEventNumber: 0,
          working: false,
        }
      bind(id)
      return store.change(
        id,
        async (view): Promise<ChatWorkspaceSummary> => {
          const summary = await view.workspaceSummary()
          if (!options?.messageWaiting) return summary
          const waitingAt = await view.oldestWaitingMessageAt()
          return { ...summary, messageWaiting: waitingAt !== undefined }
        },
        publish,
      )
    })
  }

  async accept(first: FirstWorkspaceMessage) {
    const { env, store, bind, publish, dependencies } = this.options
    bind(first.workspaceId)
    const identity = await firstMessageIdentity(env, first.workspaceId)
    const sender = requireFirstMessage(identity, first)
    const accepted = await store.change(
      first.workspaceId,
      async (transaction) => {
        const message = await admitFirstMessage(
          transaction,
          first,
          sender,
          dependencies,
          identity?.archivedAt !== null,
        )
        await transaction.saveFirstMessageAdmission(first)
        return message
      },
      publish,
    )
    dependencies.waitUntil(
      dependencies.copyAttachedPictures(
        first.workspaceId,
        accepted.attachments,
      ),
    )
    return accepted
  }

  /** `memory`: the stop kept the running programs, so the services stay. */
  async stop(
    workspaceId: string,
    keepQueued?: boolean,
    restartFailed?: boolean,
    memory?: boolean,
  ): Promise<void> {
    const { store, bind, publish, closeRunner, dependencies } = this.options
    bind(workspaceId)
    if (restartFailed) this.options.closeRunnerAfterRestartFailure()
    else await closeRunner(workspaceId, memory)
    await store.change(
      workspaceId,
      async (transaction) => {
        await transaction.emit({ type: 'ports.updated', ports: null })
        await stopDispatchedTurns(
          transaction,
          keepQueued ? dependencies.randomId : undefined,
        )
      },
      publish,
    )
  }

  stopTurnsForRestart(workspaceId: string): Promise<void> {
    const { store, publish, dependencies } = this.options
    return store.change(
      workspaceId,
      (transaction) => stopDispatchedTurns(transaction, dependencies.randomId),
      publish,
    )
  }

  async commit(
    workspaceId: string,
    event: WorkspaceEvent,
    occurredAt?: number,
  ): Promise<void> {
    const { store, bind, publish } = this.options
    bind(workspaceId)
    await store.change(
      workspaceId,
      (transaction) => transaction.emit(event, occurredAt),
      publish,
    )
  }

  async revokePreviews(
    workspaceId: string,
    previewIds: readonly string[],
  ): Promise<void> {
    const { store, bind, publish } = this.options
    bind(workspaceId)
    await store.change(
      workspaceId,
      async (transaction) => {
        for (const id of previewIds) await transaction.previews.revoke(id)
      },
      publish,
    )
  }
}
