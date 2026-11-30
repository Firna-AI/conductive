// @vitest-environment happy-dom

import { act } from 'react'
import { expect, it } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { filePaths } from '../../shared/files'
import { accessibleName } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import {
  fakeWorkers,
  heldFetch,
  mountRoot,
  shownRows,
  startedFiles,
} from '../mount-test-kit'
import { DiffPage } from './DiffPage'
import { pageFrame, standInShell } from './html-test-kit'

// Which diff tabs have the switch between Preview and Diff: the diff tab of
// a Markdown file, and of an HTML file with Preview.

const { org, workspace: id } = FAKE_IDS

/** A text diff that changes the one line of the file, or deletes the file. */
function textDiff(
  path: string,
  after: string | null,
  displayPath?: string,
): DiffResponse {
  return {
    path,
    ...(displayPath ? { displayPath } : {}),
    baseBranch: 'main',
    oldContent: 'First draft\n',
    newContent: after === null ? null : `${after}\n`,
    binary: false,
    patch:
      after === null
        ? '@@ -1 +0,0 @@\n-First draft\n'
        : `@@ -1 +1 @@\n-First draft\n+${after}\n`,
  }
}

/** The switch, the rows of the diff, and the titles of the states on screen. */
function seen(container: HTMLElement) {
  const radios = [...container.querySelectorAll('[role="radio"]')]
  return {
    radios: radios.map(accessibleName),
    checked: radios
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
      .map(accessibleName),
    rows: shownRows(container).length,
    titles: [...container.querySelectorAll('h2')].map((h2) => h2.textContent),
  }
}

it('shows the switch on the diff tab of a Markdown file and of an HTML file with Preview, and Diff with no switch on each other diff tab, also when its address names Preview', async () => {
  fakeWorkers()
  const server = new FakeApiServer()
  const tooLarge = {
    error: {
      code: 'file_too_large',
      message: 'The diff is too large to open.',
      sizeBytes: 6_000_000,
      limitBytes: 5_242_880,
    },
  }
  const binary: DiffResponse = {
    path: 'docs/logo.md',
    baseBranch: 'main',
    oldContent: null,
    newContent: null,
    binary: true,
    patch: '',
  }
  const tabs: Record<string, { path: string; reply: unknown; status: number }> =
    {
      Markdown: {
        path: 'docs/guide.md',
        reply: textDiff('docs/guide.md', '# Guide'),
        status: 200,
      },
      HTML: {
        path: 'site/index.html',
        reply: textDiff('site/index.html', '<h1>Shop</h1>'),
        status: 200,
      },
      'Markdown over the read limit': {
        path: 'docs/huge.md',
        reply: tooLarge,
        status: 413,
      },
      code: {
        path: 'src/cart.ts',
        reply: textDiff('src/cart.ts', 'export const total = 2'),
        status: 200,
      },
      'deleted Markdown': {
        path: 'docs/old.md',
        reply: textDiff('docs/old.md', null),
        status: 200,
      },
      'binary Markdown': { path: binary.path, reply: binary, status: 200 },
      'dot-named HTML': {
        path: 'site/.draft.html',
        reply: textDiff('site/.draft.html', '<h1>Draft</h1>'),
        status: 200,
      },
      'HTML whose label hides a secret value': {
        path: 'site/acme-7f3k.html',
        reply: textDiff(
          'site/acme-7f3k.html',
          '<h1>Shop</h1>',
          'site/[redacted].html',
        ),
        status: 200,
      },
    }
  for (const { path, reply, status } of Object.values(tabs)) {
    server.json('GET', filePaths.diff(org, id, path), reply, status)
  }
  // Preview of a Markdown file reads the file, as its file tab does.
  const guide = '# Guide\n'
  server.json('GET', filePaths.content(org, id, 'docs/guide.md'), {
    path: 'docs/guide.md',
    mediaType: 'text/markdown',
    encoding: 'utf-8',
    content: guide,
    sizeBytes: new TextEncoder().encode(guide).byteLength,
  })
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const shown: Record<string, unknown> = {}
  for (const [name, { path }] of Object.entries(tabs)) {
    const { calls, preview } = standInShell()
    const view = mountRoot()
    view.render(
      <DiffPage
        files={files}
        htmlPreview={preview({ kind: 'page', frame: pageFrame, kept: false })}
        layout="desktop"
        navigation={testNavigation()}
        tab={{ kind: 'diff', path, mode: 'preview' }}
      />,
    )
    await act(async () => {
      await held.release()
    })
    shown[name] = { ...seen(view.container), calls: [...calls] }
    view.unmount()
  }

  const preview = { radios: ['Preview', 'Diff'], checked: ['Preview'] }
  // The diff of a changed line has the row of its hunk, the old line, and
  // the new line.
  const diff = { radios: [], checked: [], rows: 3, titles: [], calls: [] }
  expect(shown).toEqual({
    Markdown: { ...preview, rows: 0, titles: [], calls: [] },
    HTML: { ...preview, rows: 0, titles: [], calls: ['show'] },
    'Markdown over the read limit': {
      ...preview,
      rows: 0,
      titles: ['See this diff in the terminal'],
      calls: [],
    },
    code: diff,
    'deleted Markdown': { ...diff, rows: 2 },
    'binary Markdown': {
      ...diff,
      rows: 0,
      titles: ['This binary file changed'],
    },
    'dot-named HTML': diff,
    'HTML whose label hides a secret value': diff,
  })
})
