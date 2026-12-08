// @vitest-environment happy-dom

import { expect, it } from 'vitest'
import type { ChangesResponse } from '../../shared/generated/ChangesResponse'
import type { FileTreeResponse } from '../../shared/generated/FileTreeResponse'
import { filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import type { HtmlPreview } from './html-preview'
import {
  mountedReport,
  mountedReportDiff,
  pageFrame,
  seen,
  standInShell,
} from './html-test-kit'

// The label of a size error against the label of a list, on the file tab
// and the diff tab of an HTML file. A new start of the cloud computer can
// hide a new value, while the kept lists still hold the labels of the old
// start.

const { org, workspace: id } = FAKE_IDS
const path = 'reports/acme-7f3k.html'
const masked = 'reports/[redacted].html'
/** Open of the shell, which a page that shows offers in its header. */
const open = <a href="https://launch.test/?path=reports">Open</a>

/**
 * The fake API where All files gives the report the label `listed`, and
 * where each read of the report and of its diff gives a size error with the
 * label `sized`. Changes does not list the report, so its diff tab waits
 * for the diff reply before it offers Preview.
 */
function serverWithLabels(listed: string, sized: string): FakeApiServer {
  const server = new FakeApiServer()
  const tree: FileTreeResponse = {
    revision: 1,
    entries: [
      { path: 'reports', name: 'reports', kind: 'directory', change: null },
      {
        path,
        ...(listed === path ? {} : { displayPath: listed }),
        name: listed.slice(listed.lastIndexOf('/') + 1),
        kind: 'file',
        change: 'modified',
      },
    ],
  }
  const changes: ChangesResponse = {
    baseBranch: 'main',
    files: [],
    summary: { files: 0, added: 0, removed: 0 },
  }
  server.json('GET', filePaths.tree(org, id), tree)
  server.json('GET', filePaths.changes(org, id), changes)
  const error = {
    code: 'file_too_large',
    message: 'The file is too large to open.',
    sizeBytes: 6_000_000,
    limitBytes: 5_242_880,
    displayPath: sized,
  }
  server.json('GET', filePaths.content(org, id, path), { error }, 413)
  server.json(
    'GET',
    filePaths.diff(org, id, path),
    { error: { ...error, currentExists: true } },
    413,
  )
  return server
}

/** The file tab or the diff tab of the report, in Preview. */
async function mountedTab(server: FakeApiServer, kind: 'file' | 'diff') {
  if (kind === 'file') {
    const { view, render, release } = await mountedReport(server, path)
    return { view, release, render: (page: HtmlPreview) => render(page) }
  }
  const { view, render, release } = await mountedReportDiff(server, path)
  return {
    view,
    release,
    render: (page: HtmlPreview) => render(page, 'preview'),
  }
}

/**
 * The name and the header label of a page, and what it shows of Preview:
 * the frame, the switch, the actions of the page, such as Reload, and Open.
 */
function shownPage(container: HTMLElement, calls: readonly string[]) {
  const { frame, checked, buttons, links } = seen(container)
  return {
    name: container.querySelector('section')?.getAttribute('aria-label'),
    label: container.querySelector('span[title]')?.getAttribute('title'),
    frame,
    checked,
    // The diff tab offers Download while its read runs, apart from Preview.
    actions: buttons.filter((name) => !name.startsWith('Download ')),
    links,
    calls: [...calls],
  }
}

/**
 * What the tab of `kind` shows after its read, and at a return to the tab
 * before the read of that return answers.
 */
async function shownTwice(server: FakeApiServer, kind: 'file' | 'diff') {
  const { view, render, release } = await mountedTab(server, kind)
  const { calls, preview } = standInShell()
  const page = preview({ kind: 'page', frame: pageFrame, kept: false }, open)
  render(page)
  await release()
  const read = shownPage(view.container, calls)
  // A return mounts a new page, which renders before its read answers.
  view.render(null)
  render(page)
  return { read, returned: shownPage(view.container, calls) }
}

it('names the file tab and the diff tab of an HTML file by the label of a size error that hides a secret value in place of a plain list label, also at a return, with no Preview and no Open', async () => {
  const shown = {
    file: await shownTwice(serverWithLabels(path, masked), 'file'),
    diff: await shownTwice(serverWithLabels(path, masked), 'diff'),
  }

  const hidden = {
    name: '[redacted].html',
    label: masked,
    frame: false,
    checked: [],
    actions: [],
    links: [],
  }
  // The plain list label shows the page of the file tab while its first
  // read runs, and the masked label of the size error ends that show. The
  // diff tab waits for its reply, so it never shows the page. The return
  // shows no page.
  const fileCalls = ['show', 'stop']
  expect(shown).toEqual({
    file: {
      read: { ...hidden, calls: fileCalls },
      returned: { ...hidden, calls: fileCalls },
    },
    diff: {
      read: { ...hidden, calls: [] },
      returned: { ...hidden, calls: [] },
    },
  })
})

it('keeps a list label that hides a secret value on the file tab and the diff tab of an HTML file when a size error gives a plain label', async () => {
  const shown = {
    file: await shownTwice(serverWithLabels(masked, path), 'file'),
    diff: await shownTwice(serverWithLabels(masked, path), 'diff'),
  }

  const hidden = {
    name: '[redacted].html',
    label: masked,
    frame: false,
    checked: [],
    actions: [],
    links: [],
    calls: [],
  }
  const tab = { read: hidden, returned: hidden }
  expect(shown).toEqual({ file: tab, diff: tab })
})
