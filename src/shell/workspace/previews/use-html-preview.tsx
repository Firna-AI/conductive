import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { tabKey } from '../../../chat/state/tab-order'
import { showsAsPage } from '../../../files/code/file-kind'
import { labelName, tabLabel } from '../../../files/model/file-labels'
import {
  versionOf,
  type WorkspaceFiles,
} from '../../../files/model/files-store'
import type { FilesTab } from '../../../files/navigation'
import type {
  HtmlPageView,
  HtmlPreview,
} from '../../../files/page/html-preview'
import { OpenInNewTab, PreviewFrame } from '../../../previews/PreviewFrame'
import type { ToolRequests } from '../../../terminal/tool-parts/workspace'
import { useOrgServices } from '../../context'
import type { WorkspaceContext } from '../features'
import { useTabVisits } from '../tab-visits'
import { useFilesPreviewState } from './kept-files-preview'
import { useOpenAtShow, type OpenFailure } from './open-at-show'
import {
  KeptPageFrame,
  samePage,
  usePageFrames,
  type FramedPage,
} from './page-frames'

/**
 * The preview of the file tab or the diff tab of an HTML file, for
 * `FilePage` and `DiffPage`, or undefined for another tab. The page calls
 * `show` while it shows the page of the file, and `useOpenAtShow` opens
 * the files preview of the workspace once for each show, when the app has
 * none. A show is the first show of the page, a visit that shows the tab
 * again, as `useTabVisits` says, and Reload and Try again while the app
 * has no files preview. When the workspace leaves Starting, as after a
 * Restart or a resume, the next show that the hook serves opens the files
 * preview again also while the app keeps one: the show that runs, or the
 * first show after it. A files preview that ends while the page shows
 * keeps the page until the next show, because the protocol opens a new one
 * at the next show of the tab.
 *
 * The cloud computer runs only in a running period of the files preview
 * store, which the open of the visit confirms, as
 * `useFilesPreviewConnection` says, and while the screen shows Ready. So a
 * return that first shows the saved Ready state opens nothing until the
 * visit confirms it. The tab shows the wait meanwhile, and the start of the
 * period is a show.
 *
 * While the cloud computer does not run, the hook builds no page from the
 * files preview record, which a Restart keeps. A tab keeps only the page
 * that it shows when Starting begins, and only while that show runs. Each
 * other tab, and a tab whose show ends, shows the state of the cloud
 * computer. Reload is then a show, and Open hides.
 *
 * The tab keeps the page that it showed after its files preview ends, such
 * as while the cloud computer stops, until a new files preview or a failed
 * open. The frame loads again at a new files preview, at a new version of
 * the file, and at Reload. The page renders the frame only while it shows
 * the page. On desktop the frame is a `KeptPageFrame`, so the chat keeps
 * the page loaded, and the file tab and the diff tab of one path share it,
 * as `KeptPageFrames` says. On a phone the page shows its own frame.
 */
export function useHtmlPreview(
  context: WorkspaceContext,
  tab: FilesTab,
  files: WorkspaceFiles,
): HtmlPreview | undefined {
  const path = showsAsPage(tab.path) ? tab.path : null
  /** The key of the tab, as `useTabVisits` names it, or null for another tab. */
  const key = path === null ? null : tabKey(tab)
  // Only the tab of an HTML file follows the files, for the label and the
  // version of its file.
  const read = () => (path === null ? null : files.getSnapshot())
  const snapshot = useSyncExternalStore(
    path === null ? followNothing : files.subscribe,
    read,
    read,
  )
  const { store, state } = useFilesPreviewState(context)
  const frames = usePageFrames()
  const fetch = useOrgServices(context.org.id).api.fetch
  const { org, workspace } = context
  const requests = useMemo<ToolRequests>(
    () => ({ orgId: org.id, workspaceId: workspace.id, fetch }),
    [org.id, workspace.id, fetch],
  )
  const [showing, setShowing] = useState(false)
  /** Grows at each show. The open of a show runs once. */
  const [shows, setShows] = useState(0)
  /**
   * The show from which the hook opens the files preview again, also while
   * the app has one: the count of shows when the last running period
   * started.
   */
  const [renews, setRenews] = useState<number | null>(null)
  const [failure, setFailure] = useState<{
    tab: string
    failure: OpenFailure
  } | null>(null)
  const [shownPage, setShownPage] = useState<FramedPage | null>(null)
  const [reloads, setReloads] = useState(0)

  // Another tab ends the show, the failure, and the page of the last one,
  // also the other tab of the same file. The page of the new tab starts its
  // own show.
  const [lastTab, setLastTab] = useState(key)
  if (key !== lastTab) {
    setLastTab(key)
    setShowing(false)
    setFailure(null)
    setShownPage(null)
    setReloads(0)
  }
  // The cloud computer runs in a running period of the store while the
  // screen shows Ready. The store ends a period only after the render of
  // the new state, so the shown state ends it at once for the tab.
  const { preview, running } = state
  const ready = running && context.sandbox === 'ready'
  // The start of a running period, as when the workspace leaves Starting
  // after a Restart or a resume, or when the open of a visit confirms
  // Ready, is a show that opens the files preview again, also while the
  // app keeps one. The open answers the one that lives, or a new one after
  // the end of the old one.
  const [wasReady, setWasReady] = useState(ready)
  if (ready !== wasReady) {
    setWasReady(ready)
    if (ready) {
      setFailure(null)
      setShows(shows + 1)
      setRenews(shows + 1)
    }
  }
  useTabVisits(context, (visited) => {
    if (key !== null && visited === key) {
      setFailure(null)
      setShows((count) => count + 1)
    }
  })
  const show = useCallback(() => {
    setShowing(true)
    setShows((count) => count + 1)
    return () => setShowing(false)
  }, [])

  const openFailure = failure?.tab === key ? failure.failure : null
  const onFailure = useCallback((failed: string, open: OpenFailure) => {
    setShownPage(null)
    setFailure({ tab: failed, failure: open })
  }, [])
  useOpenAtShow({
    tab: key,
    showing,
    shows,
    renews,
    ready,
    failure: openFailure,
    store,
    state,
    requests,
    onFailure,
  })

  const name =
    path === null || snapshot === null
      ? ''
      : labelName(tabLabel(snapshot, path, 'file'))
  const version =
    path === null || snapshot === null ? '' : versionOf(snapshot, path)
  // While the cloud computer does not run, a Restart keeps the files
  // preview record, but the hook builds no page from it. A tab keeps only
  // the page that it shows, while that show runs, so each other tab shows
  // the state of the cloud computer.
  const live: FramedPage | null =
    path !== null && preview !== null && ready
      ? { path, name, preview, version }
      : null
  if (live && (shownPage === null || !samePage(shownPage, live))) {
    setShownPage(live)
  }
  if (!ready && !showing && shownPage !== null) setShownPage(null)
  const page = live ?? (shownPage?.path === path ? shownPage : null)

  const reload = () => {
    if (path === null) return
    if (live !== null && openFailure === null) {
      // A files preview lives, so the frame loads the page again.
      if (frames) frames.reload(path)
      else setReloads((count) => count + 1)
      return
    }
    // Reload and Try again are a show: they open the files preview again.
    setFailure(null)
    setShows((count) => count + 1)
  }

  if (path === null) return undefined
  let view: HtmlPageView = openFailure ?? { kind: 'opening' }
  if (openFailure === null && page !== null) {
    view = {
      kind: 'page',
      frame: frames ? (
        <KeptPageFrame frames={frames} page={page} />
      ) : (
        <PreviewFrame
          file={{ path, name }}
          key={`${page.preview.id}:${page.version}:${reloads}`}
          preview={page.preview}
        />
      ),
      kept: frames !== null,
    }
  }
  return {
    view,
    open: live ? <OpenInNewTab path={path} preview={live.preview} /> : null,
    reload,
    // Only a kept frame can show in the large window, so a phone has none.
    expand:
      live && frames && openFailure === null ? () => frames.expand(path) : null,
    show,
  }
}

/** The subscription of a tab that is no HTML file: to nothing. */
function followNothing(): () => void {
  return () => {}
}
