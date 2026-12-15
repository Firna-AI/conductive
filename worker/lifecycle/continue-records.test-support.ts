import { WORKSPACE_ID } from '../chat/harness.test-support'
import { TEST_TIME, type TestHarness } from '../test-support/harness'
import { continueFixture } from './continue.test-support'
import { continueJobKey } from './continue-types'

export async function continueRecordsFixture(
  harness: TestHarness,
  beforeWrite?: () => Promise<void>,
) {
  const f = await continueFixture(harness)
  const { DB: db } = f.env
  const records = new WeakSet<D1PreparedStatement>()
  const batches: { size: number; written: Promise<unknown> }[] = []
  f.options.env = {
    ...f.env,
    DB: new Proxy(db, {
      get(target, key) {
        if (key === 'prepare')
          return (sql: string) => {
            const statement = target.prepare(sql)
            if (!sql.includes('INSERT INTO job_steps')) return statement
            return new Proxy(statement, {
              get(target, key, receiver) {
                if (key !== 'bind') return Reflect.get(target, key, receiver)
                return (...values: unknown[]) => {
                  const bound = target.bind(...values)
                  records.add(bound)
                  return bound
                }
              },
            })
          }
        if (key === 'batch')
          return <T>(statements: D1PreparedStatement[]) => {
            if (!statements.some((statement) => records.has(statement)))
              return target.batch<T>(statements)
            const written = beforeWrite
              ? beforeWrite().then(() => target.batch<T>(statements))
              : target.batch<T>(statements)
            batches.push({ size: statements.length, written })
            return written
          }
        const member: unknown = Reflect.get(target, key)
        return typeof member === 'function' ? member.bind(target) : member
      },
    }),
  }
  let now = TEST_TIME
  f.options.dependencies.now = () => now
  const start = async () => {
    const pending = await f.start()
    if (pending.state !== 'pending')
      throw new Error('Expected pending Continue.')
    return pending.continueId
  }
  const rows = async (jobId: string) =>
    (
      await db
        .prepare(
          `SELECT job_id AS jobId, job_kind AS jobKind, org_id AS orgId,
           workspace_id AS workspaceId, step, started_at AS startedAt,
           ended_at AS endedAt, outcome, worker_version AS workerVersion
           FROM job_steps WHERE job_id = ? ORDER BY started_at, step`,
        )
        .bind(jobId)
        .all()
    ).results
  const expected = (
    jobId: string,
    steps: readonly (readonly [string, number, number, 'done' | 'failed'])[],
  ) =>
    steps.map(([step, start, end, outcome]) => ({
      jobId,
      jobKind: 'continue',
      orgId: f.org.id,
      workspaceId: WORKSPACE_ID,
      step,
      startedAt: TEST_TIME + start,
      endedAt: TEST_TIME + end,
      outcome,
      workerVersion: 'records-test-version',
    }))
  return {
    f,
    batches,
    start,
    rows,
    expected,
    savedFields: async (id: string) =>
      Object.keys(
        (await f.storage.get<object>(continueJobKey(id))) ?? {},
      ).sort(),
    setTime: (elapsed: number) => {
      now = TEST_TIME + elapsed
    },
  }
}
