// @vitest-environment happy-dom

import { act, useState } from 'react'
import { expect, it } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import type { FileResponse } from '../../shared/generated/FileResponse'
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
import type { FileActionTargets } from './file-actions'

// The Preview of the diff tab of a Markdown file, and its switch.

const { org, workspace: id } = FAKE_IDS

/** Stands in for the shell: it shows each diff tab that the page navigates to. */
function Shell(props: {
  files: WorkspaceFiles
  first: DiffTab
  navigation: FilesNavigation
  targets?: FileActionTargets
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
      targets={props.targets}
    />
  )
}

/** The read of a Markdown file, as the file tab reads it. */
function markdownFile(path: string, content: string): FileResponse {
  return {
    path,
    mediaType: 'text/markdown',
    encoding: 'utf-8',
    content,
    sizeBytes: new TextEncoder().encode(content).byteLength,
  }
}

/** The diff tab of `path` in Preview, over a started store. */
async function mountedPreview(
  server: FakeApiServer,
  path: string,
  targets?: FileActionTargets,
) {
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const navigation = testNavigation()
  const view = mountRoot()
  view.render(
    <Shell
      files={files}
      first={{ kind: 'diff', path, mode: 'preview' }}
      navigation={navigation}
      targets={targets}
    />,
  )
  const release = () =>
    act(async () => {
      await held.release()
    })
  await release()
  const fileReads = () =>
    requestLines(server).filter(
      (line) => line === `GET ${filePaths.content(org, id, path)}`,
    ).length
  return { view, navigation, release, fileReads }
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

it('renders the file of a Markdown diff in Preview as its file tab reads it, reads it only in Preview, keeps the changed lines, Copy, and Download, and its switch shows Diff and then Preview again', async () => {
  const workers = fakeWorkers()
  const server = new FakeApiServer()
  const path = 'docs/guide.md'
  const text = '# Checkout guide\n\nRun the checks.\n'
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: '# Guide\n',
    newContent: text,
    binary: false,
    patch: '@@ -1 +1,3 @@\n-# Guide\n+# Checkout guide\n+\n+Run the checks.\n',
  } satisfies DiffResponse)
  server.json('GET', filePaths.content(org, id, path), markdownFile(path, text))
  const { view, navigation, release, fileReads } = await mountedPreview(
    server,
    path,
  )
  workers.made[0].answer()
  const inPreview = { ...page(view.container), fileReads: fileReads() }

  press(view.container, 'radio', 'Diff')
  const inDiff = { ...page(view.container), fileReads: fileReads() }
  press(view.container, 'radio', 'Preview')
  await release()
  workers.live()[0].answer()

  const header = ['Download guide.md', '3 lines added, 1 removed']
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
      fileReads: 1,
    },
    inDiff: {
      headings: [],
      rows: 5,
      checked: ['Diff'],
      header,
      copies: true,
      fileReads: 1,
    },
    back: ['Checkout guide'],
    visited: [
      { kind: 'diff', path },
      { kind: 'diff', path, mode: 'preview' },
    ],
  })
})

it('renders the target of a changed link in Preview as its file tab reads it, while Diff and Copy keep the text of the diff', async () => {
  const workers = fakeWorkers()
  const server = new FakeApiServer()
  const path = 'CLAUDE.md'
  // Git keeps a link as the path of its target. The file read follows it.
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: 'README.md',
    newContent: 'AGENTS.md',
    binary: false,
    patch: '@@ -1 +1 @@\n-README.md\n+AGENTS.md\n',
  } satisfies DiffResponse)
  const target = '# Agent rules\n\nKeep each file short.\n'
  server.json(
    'GET',
    filePaths.content(org, id, path),
    markdownFile(path, target),
  )
  const copied: string[] = []
  const targets: FileActionTargets = {
    writeText: async (text) => {
      copied.push(text)
    },
    download: async () => true,
  }
  const { view } = await mountedPreview(server, path, targets)
  expect(workers.made.map((worker) => worker.posted)).toEqual([[target]])

  workers.made[0].answer()
  const headings = page(view.container).headings
  press(view.container, 'button', 'Copy the text of CLAUDE.md')
  await act(async () => {})
  press(view.container, 'radio', 'Diff')
  expect({ headings, copied, rows: shownRows(view.container) }).toEqual({
    headings: ['Agent rules'],
    copied: ['AGENTS.md'],
    rows: [
      ['@@ -1 +1 @@'],
      ['1', '', '−', 'README.md'],
      ['', '1', '+', 'AGENTS.md'],
    ],
  })
})
