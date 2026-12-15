import { activeOrgPredicate } from '../data/org-access'
import type { AppEnv } from '../env'
import { activeAdminMemberPredicate } from '../data/active-admin'
import { HttpError, isRecord } from '../http'
import { decrypt } from '../security/crypto'
import { readSavedScript, type SavedScript } from './saved-script'
import { parseOrgEnvironment, type OrgEnvironment } from './org-environment'

export interface ImageSettings {
  orgId: string
  installScript: SavedScript
  startupScript: SavedScript
  skillsRepository: string
  skillsRulesFile: string
  trustedSkillsRepository: string
  envVarsCiphertext: string | null
  revision: number
}

export interface SelectedRepository {
  id: string
  orgId: string
  fullName: string
  defaultBranch: string
}

export function readRepositories(value: unknown): SelectedRepository[] {
  if (!Array.isArray(value)) throw new Error('Invalid stored repository list')
  return value.map((entry: unknown) => {
    if (
      !isRecord(entry) ||
      typeof entry.id !== 'string' ||
      typeof entry.orgId !== 'string' ||
      typeof entry.fullName !== 'string' ||
      typeof entry.defaultBranch !== 'string'
    )
      throw new Error('Invalid stored repository')
    return {
      id: entry.id,
      orgId: entry.orgId,
      fullName: entry.fullName,
      defaultBranch: entry.defaultBranch,
    }
  })
}

export async function readImageSettings(
  db: D1Database,
  orgId: string,
): Promise<ImageSettings> {
  const row = await db
    .prepare(
      `SELECT org_id AS orgId, install_script AS installScript,
       startup_script AS startupScript, skills_repository AS skillsRepository,
       skills_rules_file AS skillsRulesFile,
       trusted_skills_repository AS trustedSkillsRepository,
       env_vars_ciphertext AS envVarsCiphertext, revision
     FROM settings WHERE org_id = ?`,
    )
    .bind(orgId)
    .first<
      Omit<ImageSettings, 'installScript' | 'startupScript'> & {
        installScript: string
        startupScript: string
      }
    >()
  if (!row)
    throw new HttpError(404, 'org_not_found', 'The org is not available.')
  return {
    ...row,
    installScript: readSavedScript(row.installScript),
    startupScript: readSavedScript(row.startupScript),
  }
}

export async function selectedRepositories(
  db: D1Database,
  orgId: string,
): Promise<SelectedRepository[]> {
  const { results } = await db
    .prepare(
      `SELECT id, org_id AS orgId, full_name AS fullName, default_branch AS defaultBranch
     FROM repositories WHERE org_id = ? AND selected = 1 ORDER BY id`,
    )
    .bind(orgId)
    .all<SelectedRepository>()
  return results
}

export async function repositoriesWithSavedValues(
  db: D1Database,
  orgId: string,
  repositories: readonly SelectedRepository[],
): Promise<SelectedRepository[]> {
  const { results } = await db
    .prepare(
      `SELECT id, full_name AS fullName, default_branch AS defaultBranch
       FROM repositories WHERE org_id = ? AND id IN (SELECT value FROM json_each(?))`,
    )
    .bind(
      orgId,
      JSON.stringify(repositories.map((repository) => repository.id)),
    )
    .all<Pick<SelectedRepository, 'id' | 'fullName' | 'defaultBranch'>>()
  const savedById = new Map(results.map((row) => [row.id, row]))
  return repositories.map((repository) => {
    const saved = savedById.get(repository.id)
    return saved
      ? {
          ...repository,
          fullName: saved.fullName,
          defaultBranch: saved.defaultBranch,
        }
      : repository
  })
}

/** Settings writers use this context to keep encrypted values bound to their org. */
export function orgEnvironmentContext(orgId: string): string {
  return JSON.stringify(['org-environment', orgId])
}

export async function workspaceRepository(
  db: D1Database,
  orgId: string,
  repositoryId: string,
): Promise<SelectedRepository> {
  const row = await db
    .prepare(
      'SELECT id, org_id AS orgId, full_name AS fullName, default_branch AS defaultBranch FROM repositories WHERE org_id = ? AND id = ?',
    )
    .bind(orgId, repositoryId)
    .first<SelectedRepository>()
  if (!row)
    throw new HttpError(
      404,
      'repository_not_found',
      'The repository is not available.',
    )
  return row
}

export async function workspaceEnvironmentSettings(
  env: AppEnv,
  orgId: string,
  ciphertext?: string | null,
): Promise<OrgEnvironment> {
  const stored =
    ciphertext === undefined
      ? (await readImageSettings(env.DB, orgId)).envVarsCiphertext
      : ciphertext
  if (!stored) return {}
  const value: unknown = JSON.parse(
    await decrypt(
      stored,
      orgEnvironmentContext(orgId),
      env.BOAT_KEY_ENCRYPTION_KEY,
    ),
  )
  return parseOrgEnvironment(value)
}

export function firstOrgAdmin(
  db: D1Database,
  orgId: string,
): Promise<{ userId: string } | null> {
  return db
    .prepare(
      `SELECT user_id AS userId FROM org_members JOIN orgs ON orgs.id = org_members.org_id
     WHERE org_id = ? AND role = 'admin' AND orgs.deleted_at IS NULL ORDER BY joined_at, user_id LIMIT 1`,
    )
    .bind(orgId)
    .first<{ userId: string }>()
}

export function firstActiveOrgAdmin(
  db: D1Database,
  orgId: string,
): Promise<{ userId: string } | null> {
  return db
    .prepare(
      `SELECT m.user_id AS userId FROM org_members m
       JOIN orgs o ON o.id = m.org_id
       WHERE m.org_id = ? AND ${activeAdminMemberPredicate('m')} AND o.deleted_at IS NULL AND ${activeOrgPredicate('o')}
       ORDER BY m.joined_at, m.user_id LIMIT 1`,
    )
    .bind(orgId)
    .first<{ userId: string }>()
}
