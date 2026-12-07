import { activeOrgPredicate } from '../../data/org-access'
import { readSourceJob, type SourceJob } from './source-data'

/**
 * Writes the first source job of a build for a test. Production writes the
 * jobs of an image run in one statement.
 */
export async function insertSourceJob(
  db: D1Database,
  orgId: string,
  buildId: string,
  sandboxId: string,
  providerAccount: string,
): Promise<SourceJob> {
  await db
    .prepare(
      `INSERT INTO image_source_jobs (build_id, org_id, sandbox_id, provider_account, phase)
       SELECT ?, ?, ?, ?, 'layout-starting' WHERE EXISTS (
         SELECT 1 FROM image_builds b JOIN orgs o ON o.id = b.org_id
         WHERE b.id = ? AND b.org_id = ? AND b.sandbox_id = ?
         AND b.provider_account = ?
         AND b.state = 'running' AND o.deleted_at IS NULL AND ${activeOrgPredicate('o')})`,
    )
    .bind(
      buildId,
      orgId,
      sandboxId,
      providerAccount,
      buildId,
      orgId,
      sandboxId,
      providerAccount,
    )
    .run()
  const job = await readSourceJob(db, buildId)
  if (!job) throw new Error('Missing source ownership')
  return job
}
