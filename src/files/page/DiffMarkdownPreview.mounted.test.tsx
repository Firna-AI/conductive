// @vitest-environment happy-dom

import { act, useState } from 'react'
import { expect, it } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { requestLines } from '../../app/test-kit'
import { filePaths } from '../../shared/files'
import { accessibleName } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import type { WorkspaceFiles } from '../model/files-store'
import {
  fakeWorkers,
  heldFetch,
  mountRoot,
  press,
  shownRows,
  startedFiles,
} from '../mount-test-kit'
import type { DiffTab, FilesNavigation } from '../navigation'
import { DiffPage } from './DiffPage'

// The Preview of the diff tab of a Markdown file, and its switch.

const { org, workspace: id } = FAKE_IDS

/** Stands in for the shell: it shows each diff tab that the page navigates to. */
function Shell(props: {
  files: WorkspaceFiles
  first: DiffTab
  navigation: FilesNavigation
}) {
  const [tab, setTab] = useState(props.first)
  const navigation: FilesNavigation = {
    href: props.navigation.href,
    navigate: (target) => {
      props.navigation.navigate(target)
      if (target.kind === 'diff') setTab(target)
    },
    keep: props.navigation.keep,
  }
  return (
    <DiffPage
      files={props.files}
      layout="desktop"
      navigation={navigation}
      tab={tab}
    />
  )
}

/**
 * The headings of the rendered text, the rows of the diff, the checked
 * view, and the actions of the header: Download, the changed lines, and
 * whether Copy works.
 */
function page(container: HTMLElement) {
  const header = container.querySelector('section > div:first-child')
  const copy = header?.querySelector<HTMLButtonElement>(
    'button[aria-label^="Copy"]',
  )
  return {
    headings: [...container.querySelectorAll('h1')].map((h1) => h1.textContent),
    rows: shownRows(container).length,
    checked: [...container.querySelectorAll('[aria-checked="true"]')].map(
      accessibleName,
    ),
    header: [
      ...(header?.querySelectorAll(
        'button[aria-label^="Download"], [role="img"]',
      ) ?? []),
    ].map(accessibleName),
    copies: copy ? !copy.disabled : null,
  }
}

it('renders the new text of a Markdown diff in Preview from the diff alone, keeps the changed lines, Copy, and Download, and its switch shows Diff and then Preview again', async () => {
  const workers = fakeWorkers()
  const server = new FakeApiServer()
  const path = 'docs/guide.md'
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: '# Guide\n',
    newContent: '# Checkout guide\n\nRun the checks.\n',
    binary: false,
    patch: '@@ -1 +1,3 @@\n-# Guide\n+# Checkout guide\n+\n+Run the checks.\n',
  } satisfies DiffResponse)
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const navigation = testNavigation()
  const view = mountRoot()
  view.render(
    <Shell
      files={files}
      first={{ kind: 'diff', path, mode: 'preview' }}
      navigation={navigation}
    />,
  )
  await act(async () => {
    await held.release()
  })
  // The parse gets the new text of the diff, and no read of the file runs.
  const header = ['Download guide.md', '3 lines added, 1 removed']
  expect({
    parsed: workers.made.map((worker) => worker.posted),
    fileReads: requestLines(server).filter(
      (line) => line === `GET ${filePaths.content(org, id, path)}`,
    ),
    checked: page(view.container).checked,
  }).toEqual({
    parsed: [['# Checkout guide\n\nRun the checks.\n']],
    fileReads: [],
    checked: ['Preview'],
  })
  workers.made[0].answer()
  const inPreview = page(view.container)

  press(view.container, 'radio', 'Diff')
  const inDiff = page(view.container)
  press(view.container, 'radio', 'Preview')
  workers.live()[0].answer()

  expect({
    inPreview,
    inDiff,
    back: page(view.container).headings,
    visited: navigation.visited,
  }).toEqual({
    inPreview: {
      headings: ['Checkout guide'],
      rows: 0,
      checked: ['Preview'],
      header,
      copies: true,
    },
    inDiff: { headings: [], rows: 5, checked: ['Diff'], header, copies: true },
    back: ['Checkout guide'],
    visited: [
      { kind: 'diff', path },
      { kind: 'diff', path, mode: 'preview' },
    ],
  })
})
