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
// diff gives no text: a diff over the read limit, and a binary diff.

const { org, workspace: id } = FAKE_IDS

/** The titles of the states on screen, such as the error of a read. */
function titles(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('h2')].map((h2) => h2.textContent)
}

/** The text of the page under its header. */
function bodyText(container: HTMLElement): string | undefined {
  return container.querySelector('section > div:last-child')?.textContent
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
