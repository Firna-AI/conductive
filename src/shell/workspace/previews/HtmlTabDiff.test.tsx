// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import type { DiffResponse } from '../../../shared/generated/DiffResponse'
import { filePaths } from '../../../shared/files'
import { previewLaunchUrl } from '../../../shared/previews'
import { workspaceViewPath } from '../../../shared/workspace-view'
import { byRole, queryByRole } from '../../../test-support/dom-queries'
import type { FakeApiServer } from '../../../test-support/fake-api'
import { fakeFilesPreview } from '../../../test-support/fake-tool-routes'
import { FAKE_IDS } from '../../../test-support/fixtures/core'
import { workspaceFixtures } from '../../../test-support/fixtures/workspaces'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
  waitFor,
} from '../../../test-support/mount'
import { click, settle } from '../../test-mount'
import { filesHref } from '../files/files-address'
import { openTab } from '../wiring-test-kit'
import {
  frameOf,
  openCount,
  opened,
  opens,
  pageOf,
  reportHref,
  reportPath as path,
  serverWithReport,
} from './html-tab-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace: id } = FAKE_IDS
const diffTab = { kind: 'diff', path, mode: 'preview' } as const
const diffHref = filesHref(org, id, diffTab)
/** The large window that Expand opens, while it shows. */
const windowOf = (view: HTMLElement) =>
  view.querySelector<HTMLElement>('[role="dialog"]')

/**
 * The fake API with the report, its diff, and a saved view that holds the
 * file tab and the diff tab of the report, in Preview.
 */
function serverWithBothTabs(): FakeApiServer {
  const server = serverWithReport()
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: '<!doctype html>\n<h1>Report</h1>\n',
    newContent: '<!doctype html>\n<h1>Checkout report</h1>\n',
    binary: false,
    patch:
      '@@ -1,2 +1,2 @@\n <!doctype html>\n-<h1>Report</h1>\n+<h1>Checkout report</h1>\n',
  } satisfies DiffResponse)
  const { view: saved } = workspaceFixtures().view
  server.json('GET', workspaceViewPath(org, id), {
    view: {
      ...saved,
      tabs: [...saved.tabs, { kind: 'file', path, mode: 'preview' }, diffTab],
      temporaryTab: null,
    },
  })
  return server
}

describe('the diff tab of an HTML file', () => {
  test('shows the loaded page of the file tab of its path in Preview with no new open, shows it in the large window at Expand and in Preview again at Close, keeps it loaded in Diff, and the page goes when the last tab of its path closes', async () => {
    holdAnimationFrames()
    const server = serverWithBothTabs()
    const { view, navigation } = await openTab(server, reportHref)
    const frame = await waitFor(() => frameOf(view), 'the page of the file tab')

    act(() => navigation.push(diffHref))
    await settle()
    const hidden = () => frame.closest('[hidden]') !== null
    expect({
      sameFrame: frameOf(view) === frame,
      hidden: hidden(),
      checked: queryByRole('radio', 'Preview', pageOf(view))?.getAttribute(
        'aria-checked',
      ),
      expand: queryByRole('button', 'Expand', pageOf(view)) !== null,
      opens: (await opens(server)).length,
    }).toEqual({
      sameFrame: true,
      hidden: false,
      checked: 'true',
      expand: true,
      opens: 1,
    })

    // Changes does not list the report, so the changed lines of the header
    // come from the diff reply.
    await waitFor(
      () => queryByRole('img', '1 lines added, 1 removed', pageOf(view)),
      'the diff reply',
    )
    click(byRole('button', 'Expand', pageOf(view)))
    await settle()
    expect({
      name: windowOf(view)?.getAttribute('aria-label'),
      holdsFrame: windowOf(view)?.contains(frame) ?? false,
    }).toEqual({ name: 'report.html', holdsFrame: true })
    click(byRole('button', 'Close', windowOf(view) ?? view))
    await settle()
    expect({
      window: windowOf(view),
      at: navigation.href(),
      checked: queryByRole('radio', 'Preview', pageOf(view))?.getAttribute(
        'aria-checked',
      ),
      shown: frameOf(view) === frame && !hidden(),
    }).toEqual({ window: null, at: diffHref, checked: 'true', shown: true })

    click(byRole('radio', 'Diff', pageOf(view)))
    await settle()
    const inDiff = { kept: frame.isConnected, hidden: hidden() }
    click(byRole('button', 'Close report.html', view))
    await settle()
    const fileTabClosed = frameOf(view) === frame
    click(byRole('button', 'Close report.html changes', view))
    await settle()
    expect({ inDiff, fileTabClosed, bothClosed: frameOf(view) }).toEqual({
      inDiff: { kept: true, hidden: true },
      fileTabClosed: true,
      bothClosed: null,
    })
  })

  test('opens the files preview again at its first show after a failed open of the file tab of its path', async () => {
    holdAnimationFrames()
    const server = serverWithBothTabs()
    fakeFilesPreview(server, 'failed')
    const { view, navigation } = await openTab(server, reportHref)
    const failed = () =>
      pageOf(view).textContent?.includes("The preview couldn't open") === true
    await waitFor(failed, 'the failure of the file tab')

    fakeFilesPreview(server, 'open')
    act(() => navigation.push(diffHref))
    await waitFor(
      () => frameOf(view) !== null || failed(),
      'the page or the failure of the diff tab',
    )
    await settle()
    expect({
      failed: failed(),
      frame: frameOf(view)?.getAttribute('src'),
      opens: openCount(server),
    }).toEqual({
      failed: false,
      frame: previewLaunchUrl(opened, path),
      opens: 2,
    })
  })
})
