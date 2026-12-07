import { writeShellWorkspace } from './feature-workspaces-data'

/** Renames or moves a workspace for a test, and says whether the write changed it. */
export async function updateShellWorkspace(
  db: D1Database,
  input: Parameters<typeof writeShellWorkspace>[1],
): Promise<boolean> {
  return (await writeShellWorkspace(db, input)).updated
}
