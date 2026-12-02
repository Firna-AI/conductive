import { requireActiveOrg } from '../data/user-access'
import { leaveWorkspaceQueue } from '../merge-queue/wake'
import { workspaceRecord } from './workspace-data'
import { storeContinuedBranch } from './continue-data'
import { endContinueSteps, sendContinueRecords } from './continue-records'
import {
  CONTINUE_JOB_KEY,
  continuedBranchKey,
  readContinueReply,
  saveContinueReply,
  type ContinueJob,
  type ContinueOptions,
} from './continue-types'

/** The move is already durable. Publication repairs it without running Git again. */
export async function publishContinue(
  options: ContinueOptions,
  job: ContinueJob,
): Promise<void> {
  await requireActiveOrg(options.env.DB, job.binding.orgId)
  const row = await storeContinuedBranch(options, job)
  await leaveWorkspaceQueue(options.env, job.binding, 'continued', {
    actorId: job.member.id,
  })
  const binding = {
    ...job.binding,
    branch: job.branch,
    defaultBranch: job.defaultBranch,
    baseBranch: job.baseBranch === job.defaultBranch ? null : job.baseBranch,
  }
  const completed = await options.chat.authorizedWorkspaceOperation(
    job.binding.id,
    async () => {
      await options.assertActive()
      await requireActiveOrg(options.env.DB, job.binding.orgId)
    },
    async (operation) => {
      const result = await operation.change(async (view) => {
        const saved = await readContinueReply(view.github, job.id)
        if (saved?.outcome?.ok && saved.outcome.value.state === 'continued')
          return { completed: job, replay: saved.publication }
        const after = view.eventNumber
        const workspace = workspaceRecord(row)
        await view.emit({ type: 'workspace.updated', workspace })
        for (const session of await view.sessions())
          await view.emit({
            type: 'workspace.continued',
            sessionId: session.id,
            member: job.member,
            branch: job.branch,
            baseBranch: job.baseBranch,
          })
        const completed = {
          ...job,
          stepTiming: endContinueSteps(
            job.stepTiming,
            options.dependencies.now,
          ),
          publication: { after, through: view.eventNumber },
          outcome: {
            ok: true,
            value: {
              state: 'continued',
              workspace,
              eventNumber: view.eventNumber,
            },
          },
        } satisfies ContinueJob
        await saveContinueReply(view.github, completed)
        await view.github.put(continuedBranchKey(job.binding.branch), job.id)
        await view.github.put(CONTINUE_JOB_KEY, completed)
        return { completed }
      })
      const { replay } = result
      if (replay) {
        let after = replay.after
        while (true) {
          const page = await options.chat.store.read(job.binding.id, (view) =>
            view.history(after, replay.through),
          )
          for (const envelope of page.events) operation.publish(envelope)
          if (!page.hasMore) break
          after = page.nextAfterEventNumber
        }
      }
      return result.completed
    },
  )
  void sendContinueRecords(options.env.DB, completed)
  await options.scheduleRefresh(binding)
  await options.run(async () => {
    const current = await options.storage.get<ContinueJob | null>(
      CONTINUE_JOB_KEY,
    )
    if (current?.id === job.id)
      await options.storage.put(CONTINUE_JOB_KEY, null)
  })
}
