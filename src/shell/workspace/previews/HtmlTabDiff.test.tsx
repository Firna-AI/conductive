// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import type { ChangesResponse } from '../../../shared/generated/ChangesResponse'
import type { DiffResponse } from '../../../shared/generated/DiffResponse'
import { filePaths } from '../../../shared/files'
import { previewLaunchUrl } from '../../../shared/previews'
import { workspaceViewPath } from '../../../shared/workspace-view'
import { byLabel, byRole, queryByRole } from '../../../test-support/dom-queries'
import type { FakeApiServer } from '../../../test-support/fake-api'
import { fakeFilesPreview } from '../../../test-support/fake-tool-routes'
import { FAKE_IDS } from '../../../test-support/fixtures/core'
import { toolFixtures } from '../../../test-support/fixtures/tools'
import { workspaceFixtures } from '../../../test-support/fixtures/workspaces'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
  waitFor,
} from '../../../test-support/mount'
import { click, settle } from '../../test-mount'
import { filesHref } from '../files/files-address'
import { linkTo, openTab } from '../wiring-test-kit'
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

/** Gives the report its diff against the base branch: its heading changed. */
function withReportDiff(server: FakeApiServer): FakeApiServer {
  server.json('GET', filePaths.diff(org, id, path), {
    path,
    baseBranch: 'main',
    oldContent: '<!doctype html>\n<h1>Report</h1>\n',
    newContent: '<!doctype html>\n<h1>Checkout report</h1>\n',
    binary: false,
    patch:
      '@@ -1,2 +1,2 @@\n <!doctype html>\n-<h1>Report</h1>\n+<h1>Checkout report</h1>\n',
  } satisfies DiffResponse)
  return server
}

/** The fake API with the report and its diff, which Changes lists. */
function serverWithChangedReport(): FakeApiServer {
  const server = withReportDiff(serverWithReport(true))
  const { changes } = toolFixtures()
  const { summary } = changes
  server.json('GET', filePaths.changes(org, id), {
    ...changes,
    files: [
      ...changes.files,
      { path, change: 'modified', added: 1, removed: 1, uncommitted: true },
    ],
    summary: {
      files: summary.files + 1,
      added: summary.added + 1,
      removed: summary.removed + 1,
    },
  } satisfies ChangesResponse)
  return server
}

/**
 * The fake API with the report, its diff, and a saved view that holds the
 * file tab and the diff tab of the report, in Preview.
 */
function serverWithBothTabs(): FakeApiServer {
  const server = withReportDiff(serverWithReport())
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

  test('starts no frame when the diff tab opens again in Diff from Changes after it closed while it showed the page, and starts a new frame at Preview', async () => {
    holdAnimationFrames()
    const server = serverWithChangedReport()
    const { view } = await openTab(server, diffHref)
    const first = await waitFor(() => frameOf(view), 'the page of the diff tab')

    click(byRole('button', 'Close report.html changes', view))
    await settle()
    const closed = frameOf(view)
    const changes = byLabel('Changed files', byLabel('Files and tools', view))
    click(linkTo(changes, filesHref(org, id, { kind: 'diff', path })))
    await settle()
    expect({
      closed,
      reopened: frameOf(view),
      checked: queryByRole('radio', 'Diff', pageOf(view))?.getAttribute(
        'aria-checked',
      ),
      opens: openCount(server),
    }).toEqual({ closed: null, reopened: null, checked: 'true', opens: 1 })

    click(byRole('radio', 'Preview', pageOf(view)))
    const frame = await waitFor(() => frameOf(view), 'the page at Preview')
    expect({
      renewed: frame !== first,
      hidden: frame.closest('[hidden]') !== null,
      address: frame.getAttribute('src'),
      opens: openCount(server),
    }).toEqual({
      renewed: true,
      hidden: false,
      address: previewLaunchUrl(opened, path),
      opens: 1,
    })
  })
})
