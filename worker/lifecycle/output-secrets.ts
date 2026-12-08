import type { AppEnv } from '../env'
import { environmentSecrets } from './org-environment'
import { workspaceEnvironmentSettings } from './settings-data'
import { keptEnvironments, runningEnvironment } from './start-environment'

/**
 * The secret values that the output filters hide: those of the running
 * start, and of each earlier start since the last cold boot, because a
 * program that kept running through a memory stop can still print them.
 * Settings edits do not replace the values that the computer holds.
 */
export async function runningOutputSecrets(
  env: AppEnv,
  workspace: { id: string; orgId: string },
): Promise<string[]> {
  const captures = [
    await runningEnvironment(env.DB, workspace.id),
    ...(await keptEnvironments(env.DB, workspace.id)),
  ]
  const secrets = new Set<string>()
  for (const capture of captures)
    for (const value of environmentSecrets(
      await workspaceEnvironmentSettings(env, workspace.orgId, capture),
    ))
      secrets.add(value)
  return [...secrets]
}
