import { useEffect, useRef } from 'react'
import { FILE_SERVER_UNAVAILABLE } from '../../../shared/previews'
import type { HtmlPageView } from '../../../files/page/html-preview'
import type {
  FilesPreviewState,
  FilesPreviewStore,
} from '../../../previews/filesPreview'
import { openFilesPreview } from '../../../previews/previewsApi'
import type { ToolRequests } from '../../../terminal/tool-parts/workspace'

/** An open of a show that failed, which shows in place of the page. */
export type OpenFailure = Extract<
  HtmlPageView,
  { kind: 'failed' | 'older-software' }
>

/**
 * Opens the files preview once for each show of the page of an HTML file,
 * when the app has none, for `useHtmlPreview`. It waits while the cloud
 * computer does not run and while an open runs. After a failed open, it
 * asks again only at the next show, so a refusal sends no loop of
 * requests, as `useTabPreview` does for a Preview tab. The first show
 * that it serves after a running period started opens the files preview
 * again, also while the app keeps one, and the open answers the one that
 * lives.
 *
 * An open belongs to the period of the store in which it started. Its
 * answer in a later period changes nothing, also no failure. A show that a
 * new connection finds opens again, because the end of the connection
 * forgot the files preview.
 */
export function useOpenAtShow(show: {
  /** The key of the tab whose page may show, or null for another tab. */
  tab: string | null
  /** The page of the tab shows. */
  showing: boolean
  /** The count of shows. The open of a show runs once. */
  shows: number
  /**
   * The show from which the open runs again, also while the app has a
   * files preview: the count of shows when the last running period started.
   */
  renews: number | null
  /** The cloud computer runs, for the tab. */
  ready: boolean
  /** The failed open of the tab, until its next show. */
  failure: OpenFailure | null
  store: FilesPreviewStore
  state: FilesPreviewState
  requests: ToolRequests
  /** Takes a failed open of the current period, with the tab of its show. */
  onFailure: (tab: string, failure: OpenFailure) => void
}): void {
  const { tab, showing, shows, renews, ready, failure, store, requests } = show
  const { onFailure } = show
  const { opening, preview, period } = show.state
  /** The last show that its open served, as its period and its count. */
  const served = useRef<string | null>(null)
  /** The renewal that an open already served, so each renewal opens once. */
  const renewed = useRef<number | null>(null)
  useEffect(() => {
    if (tab === null || !showing) return
    // The store, not this render, says whether the period runs and whether
    // an open runs, so a second run of the effect starts no second open. A
    // show counts as served in one period: a new connection forgot the
    // files preview.
    const current = store.getSnapshot()
    const thisShow = `${current.period}:${shows}`
    if (
      served.current === thisShow ||
      !ready ||
      !current.running ||
      current.opening
    ) {
      return
    }
    served.current = thisShow
    if (failure !== null) return
    // The first show that the hook serves after a running period started
    // renews the files preview: the show that runs, or a show that starts
    // with the page, which the hook builds again only once the sandbox runs.
    const renewing = renews !== null && renewed.current !== renews
    if (current.preview !== null && !renewing) return
    renewed.current = renews
    const startedIn = current.period
    store.dispatch({ type: 'open' })
    void openFilesPreview(requests).then((result) => {
      // The answer of a period that ended is no longer current, so it
      // changes neither the store nor the failure and the page of the tab.
      if (store.getSnapshot().period !== startedIn) return
      if (result.ok) {
        store.dispatch({
          type: 'opened',
          preview: result.value,
          period: startedIn,
        })
        return
      }
      store.dispatch({ type: 'open-failed', period: startedIn })
      const { code, message } = result.error
      onFailure(
        tab,
        code === FILE_SERVER_UNAVAILABLE
          ? { kind: 'older-software' }
          : { kind: 'failed', message },
      )
    })
  }, [
    tab,
    showing,
    shows,
    renews,
    ready,
    opening,
    preview,
    period,
    failure,
    store,
    requests,
    onFailure,
  ])
}
