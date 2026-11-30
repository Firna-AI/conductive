import { parseRoute } from '../../app/router'
import { appAddress } from '../../markdown/web-links'
import { previewLaunchTarget } from '../../shared/preview-launch'
import { toolHref } from './tools/tool-address'

/**
 * The page of the app that an address at the app origin opens, or null
 * when it opens none. A page of the router opens itself. The launch
 * address of a preview, which the agent tools give, opens the page of that
 * preview in the Preview tool of its workspace, with no hash. A launch
 * address with a query, such as the path of an HTML file, opens none,
 * because the Preview tool shows no path.
 */
export function appPageOf(url: URL): string | null {
  if (parseRoute(url.pathname, url.search).screen !== 'not-found') {
    return appAddress(url)
  }
  const launch = url.search === '' ? previewLaunchTarget(url.pathname) : null
  if (!launch) return null
  return toolHref(launch.orgId, launch.workspaceId, 'preview', launch.previewId)
}
