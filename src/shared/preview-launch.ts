import { API_PATHS } from './api.js'

/** The org, the workspace, and the preview that a launch address names. */
export interface PreviewLaunchTarget {
  orgId: string
  workspaceId: string
  previewId: string
}

/**
 * The target of the launch address of one preview, from the path of the
 * address, or null for another path. Each ID is decoded and not empty. The
 * Worker serves its launch page only at such a path.
 */
export function previewLaunchTarget(path: string): PreviewLaunchTarget | null {
  const match = new RegExp(
    `^${API_PATHS.orgs}/([^/]+)/workspaces/([^/]+)/previews/([^/]+)$`,
  ).exec(path)
  if (!match) return null
  try {
    const [orgId, workspaceId, previewId] = match
      .slice(1)
      .map((part) => decodeURIComponent(part))
    if (!orgId || !workspaceId || !previewId) return null
    return { orgId, workspaceId, previewId }
  } catch {
    return null
  }
}
