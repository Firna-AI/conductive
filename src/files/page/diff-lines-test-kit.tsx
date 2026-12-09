import { act, type ReactNode } from 'react'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { accessibleName } from '../../test-support/dom-queries'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import type { WorkspaceFiles } from '../model/files-store'
import type { FilesLayout } from '../navigation'
import { heldFetch, mountRoot, startedFiles } from '../mount-test-kit'
import { DiffPage } from './DiffPage'

/**
 * Test kit of the hidden lines of a diff tab, for test files that run in
 * happy-dom. Tests only.
 */

const org = FAKE_IDS.org
const id = FAKE_IDS.workspace

/** The path of the diff of `gapDiff` when a test names none. */
export const diffPath = 'src/values.ts'

/** Line `n` of the old text. */
export const line = (n: number) => `const v${n} = ${n}`

const text = (lines: readonly string[]) => lines.map((l) => `${l}\n`).join('')
const oldLines = Array.from({ length: 60 }, (_, index) => line(index + 1))
const newLines = [
  ...oldLines.slice(0, 24),
  'const v25 = 250',
  ...oldLines.slice(25, 50),
  'const extra = 0',
  ...oldLines.slice(50),
]

/**
 * A diff of `path` with one line of context: 23 lines hide above the first
 * hunk, 23 between the hunks, and 9 below the last hunk.
 */
export function gapDiff(path = diffPath): DiffResponse {
  return {
    path,
    baseBranch: 'main',
    oldContent: text(oldLines),
    newContent: text(newLines),
    binary: false,
    patch: [
      `diff --git a/${path} b/${path}`,
      `--- a/${path}`,
      `+++ b/${path}`,
      '@@ -24,3 +24,3 @@',
      ` ${line(24)}`,
      `-${line(25)}`,
      '+const v25 = 250',
      ` ${line(26)}`,
      '@@ -50,2 +50,3 @@',
      ` ${line(50)}`,
      '+const extra = 0',
      ` ${line(51)}`,
      '',
    ].join('\n'),
  }
}

/** The buttons that show hidden lines, in order. */
export function gapButtonsOf(container: ParentNode): HTMLButtonElement[] {
  return [...container.querySelectorAll('pre button')].filter(
    (button) => button instanceof HTMLButtonElement,
  )
}

/** The names of the buttons that show hidden lines, in order. */
export function gapButtons(container: ParentNode): string[] {
  return gapButtonsOf(container).map(accessibleName)
}

/** The button of the page header with the name, or null. */
export function headerButton(container: HTMLElement, name: string) {
  return (
    [...container.querySelectorAll('button')].find(
      (button) => !button.closest('pre') && accessibleName(button) === name,
    ) ?? null
  )
}

/** The files of a workspace whose sandbox serves `diffs`, and a mount. */
export async function openDiffs(diffs: readonly DiffResponse[]) {
  const server = new FakeApiServer()
  for (const diff of diffs) {
    server.json('GET', filePaths.diff(org, id, diff.path), diff)
  }
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const view = mountRoot()
  const show = async (node: ReactNode) => {
    view.render(node)
    await act(async () => {
      await held.release()
    })
  }
  return { files, view, show }
}

/** The diff page of a tab, `diffPath` when the options name no path. */
export function diffPage(
  files: WorkspaceFiles,
  options: {
    path?: string
    layout?: FilesLayout
    placeholder?: ReactNode
  } = {},
) {
  const shown = options.path ?? diffPath
  return (
    <DiffPage
      files={files}
      keepShown
      key={shown}
      layout={options.layout ?? 'desktop'}
      navigation={testNavigation()}
      placeholder={options.placeholder}
      tab={{ kind: 'diff', path: shown }}
    />
  )
}
