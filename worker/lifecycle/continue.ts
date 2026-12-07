import type { User } from '../../src/shared/api'
import type {
  ContinueWorkspaceRequest,
  ContinueWorkspaceResponse,
} from '../../src/shared/workspaces'
import { presentWorkspace } from '../data/workspace-link'
import { readMergeWorkspace } from '../github/merge-access'
import { requireFeatureResult } from '../features/result'
import { HttpError } from '../http'
import { providerForAccount } from '../sandbox/client'
import { ProviderError } from '../sandbox/errors'
import { WarningId } from '../warning-values'
import { warnWorker } from '../warnings'
import { reserveContinue } from './continue-admission'
import { authorizeContinue } from './continue-data'
import { continueFailed } from './continue-failure'
import {
  advanceContinue,
  CONTINUE_WAIT_MS,
  type ContinueProgress,
  type ContinueWait,
} from './continue-progress'
import {
  endContinueSteps,
  enterContinueStep,
  sendContinueRecords,
} from './continue-records'
import { readContinueStopCause } from './continue-stop-causes'
import {
  CONTINUE_JOB_KEY,
  continuedBranchKey,
  readContinueJob,
  readContinueReply,
  saveContinueReply,
  type ContinueJob,
  type ContinueOptions,
  type ContinueSavedReply,
} from './continue-types'

/** The durable reservation excludes dispatch. Provider waits never hold the chat queue. */
export class WorkspaceContinue implements ContinueProgress {
  scope: string | null = null
  private readonly options: ContinueOptions
  private advancing: Promise<void> = Promise.resolve()

  constructor(options: ContinueOptions) {
    this.options = options
  }

  async start(
    orgId: string,
    id: string,
    member: User,
    request: ContinueWorkspaceRequest,
    origin: string,
  ): Promise<ContinueWorkspaceResponse> {
    const old = await this.options.storage.get<string>(
      continuedBranchKey(request.expectedBranch),
    )
    if (old) return this.result(orgId, id, member.id, old, origin)
    const job = await this.options.run(async () => {
      const saved = await reserveContinue(
        this.options,
        orgId,
        id,
        member,
        request,
      )
      await this.options.activity()
      return saved
    })
    await this.options.schedule(this.options.dependencies.now())
    return this.response(job, origin)
  }

  async result(
    orgId: string,
    id: string,
    userId: string,
    continueId: string,
    origin: string,
  ): Promise<ContinueWorkspaceResponse> {
    if (!this.options.matches(id))
      throw new HttpError(
        404,
        'workspace_not_found',
        'The workspace is not available.',
      )
    await readMergeWorkspace(this.options.env.DB, orgId, id, userId)
    const reply = await readContinueReply(this.options.storage, continueId)
    if (
      !reply ||
      reply.binding.orgId !== orgId ||
      reply.binding.id !== id ||
      reply.member.id !== userId
    )
      throw new HttpError(
        404,
        'workspace_continue_unavailable',
        'This Continue request is not available. Open the workspace and try again.',
      )
    return this.response(reply, origin)
  }

  private response(
    reply: ContinueSavedReply,
    origin: string,
  ): ContinueWorkspaceResponse {
    if (!reply.outcome) return { state: 'pending', continueId: reply.id }
    const result = requireFeatureResult(reply.outcome)
    return result.state === 'continued'
      ? {
          ...result,
          workspace: presentWorkspace(result.workspace, {
            origin,
            orgId: reply.binding.orgId,
            workspaceId: reply.binding.id,
            number: result.workspace.number,
          }),
        }
      : result
  }

  async save(job: ContinueJob): Promise<void> {
    await this.options.run(async () => {
      const current = await readContinueJob(this.options.storage)
      if (!current || current.id !== job.id || current.outcome) return
      if (current.cancelled) {
        job.cancelled = true
        job.stopCause = 'cancelled'
      }
      const saved = {
        ...job,
        stepTiming: enterContinueStep(
          current.stepTiming,
          job.phase,
          this.options.dependencies.now,
        ),
      }
      if (JSON.stringify(saved) !== JSON.stringify(current))
        await this.options.storage.put(CONTINUE_JOB_KEY, saved)
    })
  }

  async finish(
    job: ContinueJob,
    outcome: NonNullable<ContinueJob['outcome']>,
  ): Promise<void> {
    this.scope = null
    const ended = await this.options.run(async () => {
      const current = await readContinueJob(this.options.storage)
      if (!current || current.id !== job.id) return null
      const completed = {
        ...job,
        outcome,
        stepTiming: endContinueSteps(
          current.stepTiming,
          this.options.dependencies.now,
        ),
      }
      await saveContinueReply(this.options.storage, completed)
      await this.options.storage.put(CONTINUE_JOB_KEY, null)
      return completed
    })
    if (!ended) return
    void sendContinueRecords(this.options.env.DB, ended)
    if (!outcome.ok)
      warnWorker({
        kind: 'workspace_continue_ended',
        workspaceId: WarningId.checked(job.binding.id),
        phase: job.phase,
        stopCause: readContinueStopCause(job.stopCause),
      })
  }

  advance(): Promise<void> {
    const work = this.advancing.then(() => this.advanceOwned())
    this.advancing = work.catch(() => undefined)
    return work
  }

  private async advanceOwned(): Promise<void> {
    const { storage, dependencies, schedule } = this.options
    let job = await readContinueJob(storage)
    if (!job || (job.outcome && job.phase !== 'publish')) {
      await schedule(null)
      return
    }
    const jobId = job.id
    const beganAt = dependencies.now()
    let wait: ContinueWait = 0
    for (let advances = 0; advances < 6; advances++) {
      wait = await this.advanceStep(job)
      job = await readContinueJob(storage)
      if (
        wait !== 0 ||
        job?.id !== jobId ||
        (job.outcome && job.phase !== 'publish') ||
        dependencies.now() - beganAt >= 5_000
      )
        break
    }
    await schedule(
      job ? dependencies.now() + (job.id === jobId ? wait : 0) : null,
    )
    if (!job) await this.options.run(() => this.options.chat.flushRunner())
  }

  private async advanceStep(job: ContinueJob): Promise<ContinueWait> {
    try {
      return await advanceContinue(this.options, this, job)
    } catch (error) {
      this.scope = null
      if (
        job.commandStarted &&
        error instanceof ProviderError &&
        error.kind === 'not_found'
      ) {
        job.processId = null
        await this.save(job)
      }
      if (
        job.phase === 'publish' ||
        (job.commandStarted && (job.phase === 'move' || job.phase === 'fetch'))
      )
        return CONTINUE_WAIT_MS
      const failure = error instanceof HttpError ? error : continueFailed(job)
      await this.finish(job, {
        ok: false,
        error: {
          status: failure.status,
          code: failure.code,
          message: failure.message,
        },
      })
      return 0
    }
  }

  async credentialSender(turnId: string): Promise<string | null | undefined> {
    const job = await readContinueJob(this.options.storage)
    if (!job || job.fetchId !== turnId) return undefined
    if (
      this.scope !== turnId ||
      job.phase !== 'fetch' ||
      job.cancelled ||
      job.outcome
    )
      return null
    if (job.processId !== null) {
      await this.options.run(() => authorizeContinue(this.options, job))
      const status = await providerForAccount(
        this.options.env,
        this.options.dependencies.fetch,
        job.providerAccount,
      ).getCommandStatus(job.sandboxId, job.processId, {
        stdoutOffset: job.stdoutOffset,
        stderrOffset: job.stderrOffset,
      })
      if (!status.running) {
        this.scope = null
        return null
      }
    }
    return this.options.run(async () => {
      const current = await readContinueJob(this.options.storage)
      if (
        !current ||
        current.id !== job.id ||
        current.phase !== 'fetch' ||
        current.cancelled ||
        this.scope !== turnId
      )
        return null
      await authorizeContinue(this.options, current)
      return this.scope === turnId ? current.member.id : null
    })
  }

  async cancel(): Promise<void> {
    this.scope = null
    const job = await readContinueJob(this.options.storage)
    if (job)
      await this.save({ ...job, cancelled: true, stopCause: 'cancelled' })
  }
}
