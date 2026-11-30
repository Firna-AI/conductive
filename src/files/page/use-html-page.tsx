import { useLayoutEffect, type ReactNode } from 'react'
import type { HtmlPreview } from './html-preview'
import { HtmlPageActions, HtmlPageBody } from './HtmlPagePreview'

/** The page of an HTML file that a file page or a diff page shows. */
interface ShownPage {
  /** The page in place of the text: the wait, the frame, or a failure. */
  body: ReactNode
  /** Reload, Expand, and Open for the header, while the page opens or shows. */
  actions: ReactNode | undefined
  /**
   * The shell keeps the frame under the page, so the page keeps only its
   * header and gives the frame its room. The body still renders, because
   * the kept frame must render to put the page into the kept frames.
   */
  below: boolean
}

/**
 * The page of an HTML file that a file page or a diff page shows in
 * Preview, or null while it shows no page. `preview` is the page of the
 * shell, or undefined while the tab shows no Preview of an HTML file. The
 * page gives way to a placeholder, such as the state of a sandbox that does
 * not run, unless the tab keeps the page that already shows in its frame.
 * It gives way to a read that finds no file too, but to no other failed
 * read, because the page has no read limit. While the page shows, the hook
 * calls `show` of the preview from a layout effect, so the shell opens the
 * files preview only then.
 */
export function useHtmlPage(
  preview: HtmlPreview | undefined,
  options: {
    /** A placeholder takes the place of the content of the tab. */
    placeholder: boolean
    /** The tab keeps what it already shows, in place of the placeholder. */
    keepShown: boolean
    /** The read of the tab found no file. */
    missing: boolean
  },
): ShownPage | null {
  const keptPage = options.keepShown && preview?.view.kind === 'page'
  const shows =
    preview !== undefined &&
    (!options.placeholder || keptPage) &&
    !options.missing
  const show = preview?.show
  useLayoutEffect(() => (shows && show ? show() : undefined), [shows, show])
  if (!shows) return null
  const { view } = preview
  const opens = view.kind === 'opening' || view.kind === 'page'
  return {
    body: <HtmlPageBody preview={preview} />,
    actions: opens ? <HtmlPageActions preview={preview} /> : undefined,
    below: view.kind === 'page' && view.kept,
  }
}
