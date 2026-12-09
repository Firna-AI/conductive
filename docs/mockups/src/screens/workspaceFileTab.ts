import type { DiffLineView } from '../components/files/diffSpecs'
import type { FileTabView } from '../components/files/FilesPanel'
import type { BackLink } from '../components/layout/Page'
import type { WorkspaceTab } from '../components/workspace/TabItem'
import { branchPictures, contextFiles, splitPath } from '../fixtures/files'
import { defined } from '../defined'
import { diffPaths } from '../diffPaths'
import { paths } from '../paths'
import type { WorkspaceState } from './workspaceState'

/**
 * The file that the centre tab shows, when the tab is a file. With masked
 * paths, a diff opens the masked seed script.
 */
export function openFile(state: WorkspaceState): FileTabView | undefined {
  switch (state.tab) {
    case 'code':
    case 'code-lines':
    case 'markdown':
      return state.tab
    case 'diff':
      return state.paths === 'masked' ? 'masked-diff' : 'diff'
    case 'unnamed-file':
      return 'unnamed'
    case 'image':
    case 'image-not-drawn':
    case 'svg':
    case 'svg-source':
    case 'svg-not-drawn':
    case 'attachment':
    case 'screenshot':
    case 'html':
    case 'html-source':
    case 'html-opening':
    case 'html-older-software':
    case 'html-failed':
      return state.tab
    case 'session':
    case 'new-session':
    case 'linked-session':
    case 'later-session':
    case 'started-session':
    case 'preview':
    case 'preview-behind':
    case 'explanation':
    case 'skill':
    case 'skill-source':
    case 'skill-loading':
    case 'skill-gone':
    case 'skill-too-large':
    case 'skill-older-software':
    case 'skill-failed':
      return undefined
  }
}

/**
 * The lines of the open diff past Git's hunks, and the screen that Expand
 * all or Collapse in its header shows. Only the pages of `app/files/diff`
 * link the control, so a press keeps the rest of the screen. A screen with
 * limited lists has no link, so no link leaves the lists of the large
 * branch.
 */
export function diffLinesOf(state: WorkspaceState): {
  lines?: DiffLineView
  linesTo?: string
} {
  if (openFile(state) !== 'diff') return {}
  const linked = state.temporary === 'opened' && state.lists !== 'limited'
  const linesTo =
    state.diffLines === 'whole-file' ? diffPaths.hunks : diffPaths.wholeFile
  return defined({
    lines: state.diffLines,
    linesTo: linked ? linesTo : undefined,
  })
}

/** The way back from a file page on a phone: to its list. */
export function backFrom(open: FileTabView): BackLink {
  switch (open) {
    case 'diff':
      return { label: 'Changes', to: paths.filesChanges }
    case 'masked-diff':
      return { label: 'Changes', to: paths.maskedPathsChanges }
    case 'unnamed':
      return { label: 'All files', to: paths.maskedPathsAllFiles }
    case 'code':
    case 'code-lines':
    case 'markdown':
    case 'image':
    case 'image-not-drawn':
    case 'svg':
    case 'svg-source':
    case 'svg-not-drawn':
    case 'attachment':
    case 'screenshot':
    case 'html':
    case 'html-source':
    case 'html-opening':
    case 'html-older-software':
    case 'html-failed':
      return { label: 'All files', to: paths.filesAll }
  }
}

/**
 * The tab of the HTML report that the state opens, in each of its views.
 * It takes the icon that All files gives a code file, and each view leads
 * to its own screen.
 */
export function htmlTab(state: WorkspaceState): WorkspaceTab | undefined {
  const tab = (to: string): WorkspaceTab => ({
    key: 'report',
    kind: 'code',
    title: splitPath(contextFiles.report).name,
    to,
    selected: true,
  })
  switch (state.tab) {
    case 'html':
      return tab(paths.html)
    case 'html-source':
      return tab(paths.htmlSource)
    case 'html-opening':
      return tab(paths.htmlOpening)
    case 'html-older-software':
      return tab(paths.htmlOlderSoftware)
    case 'html-failed':
      return tab(paths.htmlFailed)
    default:
      return undefined
  }
}

/**
 * The tab of the SVG drawing that the state opens: its picture, its source,
 * or the state of a drawing that the browser cannot draw. It takes the icon that All files gives a code file, because the
 * code view colours its source, and each view leads to its own screen.
 */
export function svgTab(state: WorkspaceState): WorkspaceTab | undefined {
  const tab = (to: string): WorkspaceTab => ({
    key: 'diagram',
    kind: 'code',
    title: splitPath(branchPictures.diagram).name,
    to,
    selected: true,
  })
  switch (state.tab) {
    case 'svg':
      return tab(paths.svg)
    case 'svg-source':
      return tab(paths.svgSource)
    case 'svg-not-drawn':
      return tab(paths.svgNotDrawn)
    default:
      return undefined
  }
}
