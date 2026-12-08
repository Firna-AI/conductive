// @vitest-environment happy-dom

import { act } from 'react'
import { expect, it } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import type { FileResponse } from '../../shared/generated/FileResponse'
import { filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import { fakeWorkers, mountRoot, press } from '../mount-test-kit'
import { markdownFile, mountedPreview, page } from './diff-markdown-test-kit'
import type { FileActionTargets } from './file-actions'
import { FilePage } from './FilePage'

// Markdown Preview of a diff tab shows its own file read, also where the
// diff gives no text: a diff over the read limit, and a binary diff. Each
// other error of the diff read shows in both modes.

const { org, workspace: id } = FAKE_IDS

/** The titles of the states on screen, such as the error of a read. */
function titles(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('h2')].map((h2) => h2.textContent)
}

/** The text of the page under its header. */
function bodyText(container: HTMLElement): string | undefined {
  return container.querySelector('section > div:last-child')?.textContent
}

/** A size error of the read limit, with the label that the Worker gives. */
function sizeError(
  path: string,
  sizeBytes: number,
  facts: { currentExists?: boolean } = {},
) {
  return {
    error: {
      code: 'file_too_large',
      message: 'The file is too large to open.',
      sizeBytes,
      limitBytes: 5_242_880,
      displayPath: path,
      ...facts,
    },
  }
}

/** The checked mode and the text of the page under its header. */
function shownMode(container: HTMLElement) {
  return { checked: page(container).checked, text: bodyText(container) }
}

it('renders the file in Preview of a Markdown diff over the read limit, and Diff shows the size error', async () => {
  const workers = fakeWorkers()
  const server = new FakeApiServer()
  const path = 'docs/history.md'
  server.json(
    'GET',
    filePaths.diff(org, id, path),
    {
      error: {
        code: 'file_too_large',
        message: 'The diff is too large to open.',
        sizeBytes: 6_000_000,
        limitBytes: 5_242_880,
      },
    },
    413,
  )
  const text = '# History\n\nThe old version was large.\n'
  server.json('GET', filePaths.content(org, id, path), markdownFile(path, text))
  const { view } = await mountedPreview(server, path)
  expect(workers.made.map((worker) => worker.posted)).toEqual([[text]])

  workers.made[0].answer()
  const inPreview = { ...page(view.container), titles: titles(view.container) }
  press(view.container, 'radio', 'Diff')
  // The diff gives no changed lines and no text, so the header has neither
  // and Copy is off in both modes.
  const header = { header: [], copies: false }
  expect({
    inPreview,
    inDiff: { ...page(view.container), titles: titles(view.container) },
  }).toEqual({
    inPreview: {
      headings: ['History'],
      rows: 0,
      checked: ['Preview'],
      ...header,
      titles: [],
    },
    inDiff: {
      headings: [],
      rows: 0,
      checked: ['Diff'],
      ...header,
      titles: ['See this diff in the terminal'],
    },
  })
})

it('shows the size error of the file read in Preview of a Markdown diff whose diff and file are both over the read limit, and the size error of the diff in Diff', async () => {
  const server = new FakeApiServer()
  const path = 'docs/archive.md'
  server.json(
    'GET',
    filePaths.diff(org, id, path),
    sizeError(path, 6_000_000, { currentExists: true }),
    413,
  )
  server.json(
    'GET',
    filePaths.content(org, id, path),
    sizeError(path, 7_000_000),
    413,
  )
  const { view } = await mountedPreview(server, path)
  const inPreview = shownMode(view.container)

  press(view.container, 'radio', 'Diff')
  expect({ inPreview, inDiff: shownMode(view.container) }).toEqual({
    inPreview: {
      checked: ['Preview'],
      text: 'Open this file in the terminalFiles up to 5 MB open here. This one has 6.7 MB.',
    },
    inDiff: {
      checked: ['Diff'],
      text: 'See this diff in the terminalFiles up to 5 MB open here. This one has 5.7 MB.',
    },
  })
})

it('shows that the file moved or was deleted in both modes of a Markdown diff whose diff read finds no file', async () => {
  fakeWorkers()
  const server = new FakeApiServer()
  const path = 'docs/moved.md'
  server.json(
    'GET',
    filePaths.diff(org, id, path),
    { error: { code: 'file_not_found', message: 'The file is not there.' } },
    404,
  )
  // The file read answers, so a Preview that skipped the error of the diff
  // would show the file.
  server.json(
    'GET',
    filePaths.content(org, id, path),
    markdownFile(path, '# Moved\n'),
  )
  const { view } = await mountedPreview(server, path)
  const inPreview = shownMode(view.container)

  press(view.container, 'radio', 'Diff')
  const moved = 'This file moved or was deleted'
  expect({ inPreview, inDiff: shownMode(view.container) }).toEqual({
    inPreview: { checked: ['Preview'], text: moved },
    inDiff: { checked: ['Diff'], text: moved },
  })
})

it('shows in Preview of a binary Markdown diff what the file tab shows of a file that is not text, with its Download', async () => {
  const server = new FakeApiServer()
  const path = 'docs/scan.md'
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: null,
    newContent: null,
    binary: true,
    patch: '',
  } satisfies DiffResponse)
  // The bytes FF FE 00 are no UTF-8 text.
  server.json('GET', filePaths.content(org, id, path), {
    path,
    mediaType: 'application/octet-stream',
    encoding: 'base64',
    content: btoa('\xff\xfe\x00'),
    sizeBytes: 3,
  } satisfies FileResponse)
  const downloads: string[] = []
  const targets: FileActionTargets = {
    writeText: async () => {},
    download: async (_client, downloaded) => {
      downloads.push(downloaded)
      return true
    },
  }
  const { view, files, release } = await mountedPreview(server, path, targets)
  const fileTab = mountRoot()
  fileTab.render(
    <FilePage
      files={files}
      layout="desktop"
      navigation={testNavigation()}
      tab={{ kind: 'file', path, mode: 'preview' }}
    />,
  )
  await release()
  const notice = 'Download this file to open itIt is a binary file.Download'
  expect({
    checked: page(view.container).checked,
    preview: bodyText(view.container),
    fileTab: bodyText(fileTab.container),
  }).toEqual({ checked: ['Preview'], preview: notice, fileTab: notice })

  press(view.container, 'button', 'Download')
  await act(async () => {})
  expect(downloads).toEqual([path])
})
