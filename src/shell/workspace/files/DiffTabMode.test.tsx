// @vitest-environment happy-dom

import { expect, test } from 'vitest'
import { routes } from '../../../app/router'
import { filePaths } from '../../../shared/files'
import { workspaceViewPath } from '../../../shared/workspace-view'
import { byLabel } from '../../../test-support/dom-queries'
import { FakeApiServer } from '../../../test-support/fake-api'
import { FAKE_IDS } from '../../../test-support/fixtures/core'
import { holdAnimationFrames } from '../../../test-support/mount'
import { click, settle } from '../../test-mount'
import { bodiesOf } from '../kept-test-kit'
import { currents, linkTo, openTab } from '../wiring-test-kit'
import { filesHref } from './files-address'

const { org, workspace: id } = FAKE_IDS

test('opening a diff Preview address saves its mode and keeps it in the Changes link', async () => {
  holdAnimationFrames()
  const server = new FakeApiServer({ savedLists: false })
  const tab = { kind: 'diff', path: 'README.md' } as const
  const other = { kind: 'diff', path: 'CHANGELOG.md' } as const
  server.json('GET', filePaths.changes(org, id), {
    baseBranch: 'main',
    files: [tab.path, other.path].map((path) => ({
      path,
      change: 'modified',
      added: 1,
      removed: 1,
      uncommitted: true,
    })),
    summary: { files: 2, added: 2, removed: 2 },
  })
  server.json('GET', filePaths.diff(org, id, tab.path), {
    path: tab.path,
    baseBranch: 'main',
    oldContent: '# Cart\n',
    newContent: '# Checkout\n',
    binary: false,
    patch: '@@ -1 +1 @@\n-# Cart\n+# Checkout\n',
  })
  const address = routes.workspace(org, id, 'files', 'diff-preview', tab.path)
  const { view, navigation } = await openTab(server, address)
  const changes = byLabel('Changed files', byLabel('Files and tools', view))
  const writes = (from: number) =>
    bodiesOf(server, 'PUT', workspaceViewPath(org, id), from)

  expect({
    current: currents(changes, address),
    other: currents(changes, filesHref(org, id, other)),
    saved: (await writes(0)).at(-1),
  }).toEqual({
    current: ['page'],
    other: [null],
    saved: expect.objectContaining({
      tabs: expect.arrayContaining([{ ...tab, mode: 'preview' }]),
      activeTab: { ...tab, mode: 'preview' },
      temporaryTab: tab,
    }),
  })

  const from = server.requests.length
  click(linkTo(changes, address))
  await settle()
  expect(navigation.href()).toBe(address)
  expect(await writes(from)).toEqual([])
})
