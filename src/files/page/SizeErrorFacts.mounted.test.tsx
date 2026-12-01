// @vitest-environment happy-dom

import { act } from 'react'
import { expect, it } from 'vitest'
import { requestLines } from '../../app/test-kit'
import { filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { envelopeAfter } from '../files-test-kit'
import { tabLabel } from '../model/file-labels'
import {
  mountedReport,
  mountedReportDiff,
  pageFrame,
  seen,
  standInShell,
} from './html-test-kit'

// The facts of a size error of the file route and the diff route: the
// label of the path, and whether the current file of a diff exists. No list
// names these HTML files, so only a read gives their labels.

const { org, workspace: id } = FAKE_IDS

/** A size error with the facts that a newer Worker gives. */
function sizeError(facts: { displayPath?: string; currentExists?: boolean }) {
  return {
    error: {
      code: 'file_too_large',
      message: 'The file is too large to open.',
      sizeBytes: 6_000_000,
      limitBytes: 5_242_880,
      ...facts,
    },
  }
}

/** The titles of the states on screen, such as the error of a read. */
function titles(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('h2')].map((h2) => h2.textContent)
}

it('shows the page of an HTML file over the read limit after a size error that gives its label, keeps the label for each tab of the path, and shows no page without a label or with a label that hides a secret value', async () => {
  const cases = {
    label: {
      path: 'coverage/report.html',
      facts: { displayPath: 'coverage/report.html' },
    },
    'no label': { path: 'coverage/report.html', facts: {} },
    'label that hides a secret value': {
      path: 'coverage/acme-7f3k.html',
      facts: { displayPath: 'coverage/[redacted].html' },
    },
  }
  const shown: Record<string, unknown> = {}
  for (const [name, { path, facts }] of Object.entries(cases)) {
    const server = new FakeApiServer()
    server.json('GET', filePaths.content(org, id, path), sizeError(facts), 413)
    const { view, files, render, release } = await mountedReport(server, path)
    const { calls, preview } = standInShell()
    render(preview({ kind: 'page', frame: pageFrame, kept: false }))
    await release()
    const snapshot = files.getSnapshot()
    shown[name] = {
      ...seen(view.container),
      calls: [...calls],
      tabs: {
        file: tabLabel(snapshot, path, 'file'),
        diff: tabLabel(snapshot, path, 'diff'),
      },
    }
    view.unmount()
  }

  const noPage = { frame: false, checked: [], buttons: [], links: [], rows: 0 }
  const secret = 'coverage/[redacted].html'
  expect(shown).toEqual({
    label: {
      frame: true,
      checked: ['Preview'],
      buttons: ['Reload'],
      links: [],
      rows: 0,
      calls: ['show'],
      tabs: { file: 'coverage/report.html', diff: 'coverage/report.html' },
    },
    // An older Worker gives no label.
    'no label': { ...noPage, calls: [], tabs: { file: null, diff: null } },
    'label that hides a secret value': {
      ...noPage,
      calls: [],
      tabs: { file: secret, diff: secret },
    },
  })
})

it('gives the diff tab of an HTML file over the read limit its switch and its page from a size error with the label, and shows Diff only when the error says that the current file is gone', async () => {
  const path = 'coverage/report.html'
  const cases = {
    exists: { displayPath: path, currentExists: true },
    gone: { displayPath: path, currentExists: false },
    // An older runner gives no file state.
    'unknown state': { displayPath: path },
  }
  const shown: Record<string, unknown> = {}
  for (const [name, facts] of Object.entries(cases)) {
    const server = new FakeApiServer()
    server.json('GET', filePaths.diff(org, id, path), sizeError(facts), 413)
    const { view, render, release } = await mountedReportDiff(server, path)
    const { calls, preview } = standInShell()
    render(preview({ kind: 'page', frame: pageFrame, kept: false }), 'preview')
    await release()
    const { frame, checked } = seen(view.container)
    shown[name] = {
      frame,
      checked,
      calls: [...calls],
      titles: titles(view.container),
    }
    view.unmount()
  }

  const page = { frame: true, checked: ['Preview'], calls: ['show'] }
  expect(shown).toEqual({
    exists: { ...page, titles: [] },
    gone: {
      frame: false,
      checked: [],
      calls: [],
      titles: ['See this diff in the terminal'],
    },
    'unknown state': { ...page, titles: [] },
  })
})

it('keeps the diff tab of a file that a size error says is gone in Diff only while the diff reads again', async () => {
  const path = 'coverage/report.html'
  const server = new FakeApiServer()
  server.json(
    'GET',
    filePaths.diff(org, id, path),
    sizeError({ displayPath: path, currentExists: false }),
    413,
  )
  const { view, render, release } = await mountedReportDiff(server, path)
  const { calls, preview } = standInShell()
  render(preview({ kind: 'page', frame: pageFrame, kept: false }), 'preview')
  await release()
  const shown = () => {
    const { frame, checked } = seen(view.container)
    return { frame, checked, calls: [...calls] }
  }
  const before = shown()

  // A change of the file reads the diff again, and the reply is held.
  act(() => {
    server.events.emit(
      envelopeAfter(server, {
        type: 'files.changed',
        delta: {
          revision: 2,
          changes: [
            {
              operation: 'upsert',
              entry: { path, name: 'report.html', kind: 'file', change: null },
            },
          ],
        },
      }),
    )
  })
  const diffReads = requestLines(server).filter(
    (line) => line === `GET ${filePaths.diff(org, id, path)}`,
  ).length

  const diffOnly = { frame: false, checked: [], calls: [] }
  expect({ before, diffReads, reading: shown() }).toEqual({
    before: diffOnly,
    diffReads: 2,
    reading: diffOnly,
  })
})
