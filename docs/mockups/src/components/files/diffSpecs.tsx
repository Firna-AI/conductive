import { FileDiff } from 'lucide-react'
import {
  checkoutMockup,
  checkoutMockupChange,
  checkoutMockupDiff,
  checkoutMockupUrl,
} from '../../fixtures/checkoutMockup'
import { readme } from '../../fixtures/fileContents'
import { readmeChange, type ChangedFile } from '../../fixtures/files'
import { maskedDiffPath } from '../../fixtures/maskedFiles'
import { diffPaths } from '../../diffPaths'
import { paths } from '../../paths'
import { diffStat } from '../../entries/components/files/DiffStat.mockup'
import { diffView } from '../../entries/components/files/DiffView.mockup'
import { markdownView } from '../../entries/components/files/MarkdownView.mockup'
import { PageFrame } from '../../../../../src/ui/components/files/PageFrame'
import { CheckoutMockupPage } from './CheckoutMockupPage'
import type { FileSpec } from './fileSpecs'
import type { FileTabView } from './FilesPanel'

/**
 * The views of the diff tabs with the switch between Preview and Diff,
 * from diff tab preview decision 1 C: README.md in Preview, and the mockup
 * of the checkout in Preview and in Diff.
 */
export type DiffPreviewView =
  'diff-markdown-preview' | 'diff-html-preview' | 'diff-html'

/** The file of an open diff tab, and the page that shows the tab. */
export type OpenDiff = { path: string; to: string }

/**
 * The diff tab that a view of the centre column shows: its file, whose row
 * Changes marks, and its page, which a press on that row shows, because a
 * press on a file that has a tab shows that tab. Other views show no diff.
 */
export function openDiffOf(
  view: FileTabView | undefined,
): OpenDiff | undefined {
  switch (view) {
    case 'diff':
      return { path: 'src/app/checkout/AddressForm.tsx', to: paths.diff }
    case 'masked-diff':
      return { path: maskedDiffPath, to: paths.maskedPaths }
    case 'diff-markdown-preview':
      return { path: readmeChange.path, to: diffPaths.markdown }
    case 'diff-html-preview':
      return { path: checkoutMockup.path, to: diffPaths.html }
    case 'diff-html':
      return { path: checkoutMockup.path, to: diffPaths.htmlDiff }
    default:
      return undefined
  }
}

/**
 * The changes that Changes lists while the tab of `view` shows. Only the
 * pages of the diff tab of the mockup of the checkout draw the branch with
 * the change to that page, so only they list it, after the other files.
 */
export function changesFor(
  changes: readonly ChangedFile[],
  view: FileTabView | undefined,
): readonly ChangedFile[] {
  return openDiffOf(view)?.path === checkoutMockup.path
    ? [...changes, checkoutMockupChange]
    : changes
}

/**
 * The header of the diff tab of a changed file: its path with the icon of a
 * diff, and its changed lines.
 */
function diffHeader(
  file: ChangedFile,
): Pick<FileSpec, 'path' | 'icon' | 'meta'> {
  return {
    path: file.path,
    icon: FileDiff,
    meta: (
      <diffStat.Component
        added={file.added}
        moklyInstance="diff-stat"
        removed={file.removed}
      />
    ),
  }
}

/**
 * The diff tab of a Markdown or an HTML file in each of its views. In
 * Preview, it shows what the tab of the file shows in Preview: README.md
 * rendered, or the page of the mockup in a frame, with Reload, Expand, and
 * Open. Expand shows that page in its large window, and Close shows the
 * diff tab again. In Diff, it shows the diff in the colours of HTML. Each
 * view keeps the changed lines, Copy, and Download of the tab.
 */
export function diffPreviewSpec(view: DiffPreviewView): FileSpec {
  switch (view) {
    case 'diff-markdown-preview':
      return {
        ...diffHeader(readmeChange),
        diffMode: 'preview',
        content: (
          <markdownView.Component
            blocks={readme}
            moklyInstance="markdown-view"
          />
        ),
      }
    case 'diff-html-preview':
      return {
        ...diffHeader(checkoutMockupChange),
        diffMode: 'preview',
        pageUrl: checkoutMockupUrl,
        content: (
          <PageFrame>
            <CheckoutMockupPage />
          </PageFrame>
        ),
      }
    case 'diff-html':
      return {
        ...diffHeader(checkoutMockupChange),
        diffMode: 'diff',
        content: (
          <diffView.Component
            hunks={checkoutMockupDiff}
            moklyInstance="diff-view"
            path={checkoutMockup.path}
          />
        ),
      }
  }
}
