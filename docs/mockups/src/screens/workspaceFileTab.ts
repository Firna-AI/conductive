import type { FileTabView } from '../components/files/FilesPanel'
import type { BackLink } from '../components/layout/Page'
import type { WorkspaceTab } from '../components/workspace/TabItem'
import {
  branchPictures,
  contextFiles,
  largeFile,
  splitPath,
} from '../fixtures/files'
import { paths } from '../paths'
import { tooLargePaths } from '../tooLargePaths'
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
    case 'too-large':
    case 'too-large-not-started':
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
 * Whether the tab shows the file, which a stopped sandbox keeps. The notice
 * of a file over the read limit shows no file, so it gives way to the state
 * of the sandbox, as the notice of a skill tab does.
 */
export function showsFile(open: FileTabView): boolean {
  return open !== 'too-large' && open !== 'too-large-not-started'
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
    case 'too-large':
    case 'too-large-not-started':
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

/**
 * The tab of the file over the read limit that the state opens: with
 * Download, or after a download that did not start. It takes the icon that
 * All files gives the file, and each view leads to its own screen.
 */
export function tooLargeTab(state: WorkspaceState): WorkspaceTab | undefined {
  const tab = (to: string): WorkspaceTab => ({
    key: 'large-file',
    kind: 'file',
    title: splitPath(largeFile.path).name,
    to,
    selected: true,
  })
  switch (state.tab) {
    case 'too-large':
      return tab(tooLargePaths.shown)
    case 'too-large-not-started':
      return tab(tooLargePaths.notStarted)
    default:
      return undefined
  }
}
