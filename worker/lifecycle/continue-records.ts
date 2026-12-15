import { unexpectedErrorFields } from '../unexpected-error'
import { warnWorker } from '../warnings'
import type { ContinueJob } from './continue-types'
import { currentWorkerVersion, workspaceStepStatement } from './job-steps'

type StepTiming = ContinueJob['stepTiming']

/** A phase starts at the same instant that its predecessor ends. */
export function enterContinueStep(
  timing: StepTiming,
  step: ContinueJob['phase'],
  now: () => number,
): StepTiming {
  if (!timing || timing.starts.some((start) => start.step === step))
    return timing
  const at = now()
  const startedAt = Math.max(at, timing.starts.at(-1)?.startedAt ?? at)
  return { starts: [...timing.starts, { step, startedAt }] }
}

export function endContinueSteps(
  timing: StepTiming,
  now: () => number,
): StepTiming {
  return timing && { ...timing, endedAt: now() }
}

/** Pending D1 I/O keeps the Durable Object alive after the alarm returns. */
export async function sendContinueRecords(
  db: D1Database,
  job: ContinueJob,
): Promise<void> {
  const { stepTiming, outcome } = job
  if (stepTiming?.endedAt === undefined || !outcome) return
  const { starts, endedAt } = stepTiming
  const workerVersion = currentWorkerVersion()
  try {
    await db.batch(
      starts.map(({ step, startedAt }, index) => {
        const next = starts[index + 1]
        return workspaceStepStatement(db, {
          jobId: job.id,
          jobKind: 'continue',
          orgId: job.binding.orgId,
          workspaceId: job.binding.id,
          step,
          startedAt,
          endedAt: next?.startedAt ?? Math.max(startedAt, endedAt),
          outcome: next || outcome.ok ? 'done' : 'failed',
          workerVersion,
        })
      }),
    )
  } catch {
    // Only the call site goes into the log. A D1 error can contain row values.
    warnWorker({
      kind: 'unexpected_error',
      ...unexpectedErrorFields(new Error()),
    })
  }
}
