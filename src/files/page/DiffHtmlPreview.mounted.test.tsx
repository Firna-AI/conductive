// @vitest-environment happy-dom

import { describe, expect, it } from 'vitest'
import { accessibleName } from '../../test-support/dom-queries'
import { press } from '../mount-test-kit'
import {
  mountedReportDiff,
  pageFrame,
  reportDiff,
  reportPath,
  seen,
  serverWithReportDiff,
  standInShell,
} from './html-test-kit'

/** The changed lines of the header, as a screen reader reads them. */
function changedLines(container: HTMLElement): string | null {
  const stat = container.querySelector('[role="img"][aria-label$="removed"]')
  return stat ? accessibleName(stat) : null
}

/** Whether Copy of the header works. */
function copies(container: HTMLElement): boolean {
  const copy = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Copy the text of report.html"]',
  )
  return copy !== null && !copy.disabled
}

/** The text of the page under its header. */
function bodyText(container: HTMLElement): string | undefined {
  return container
    .querySelector('section > div:last-child')
    ?.textContent?.trim()
}

describe('the diff tab of an HTML file', () => {
  it('shows the page in Preview with Reload and Open beside the changed lines, Copy, and Download, and its switch shows the diff and ends the show', async () => {
    const { view, navigation, render, release } = await mountedReportDiff(
      serverWithReportDiff(reportDiff),
    )
    const { calls, preview } = standInShell()
    const open = <a href="https://launch.test/?path=report">Open</a>
    const page = preview({ kind: 'page', frame: pageFrame, kept: false }, open)
    const shown = () => ({
      ...seen(view.container),
      changed: changedLines(view.container),
      copies: copies(view.container),
      calls: [...calls],
    })
    render(page, 'preview')
    await release()
    const header = { changed: '1 lines added, 1 removed', copies: true }
    expect(shown()).toEqual({
      frame: true,
      checked: ['Preview'],
      buttons: ['Download report.html', 'Reload'],
      links: ['Open'],
      rows: 0,
      ...header,
      calls: ['show'],
    })

    press(view.container, 'radio', 'Diff')
    render(page, 'diff')

    expect({ visited: navigation.visited, inDiff: shown() }).toEqual({
      visited: [{ kind: 'diff', path: reportPath }],
      inDiff: {
        frame: false,
        checked: ['Diff'],
        buttons: ['Download report.html'],
        links: [],
        rows: 4,
        ...header,
        calls: ['show', 'stop'],
      },
    })
  })

  it('shows the page in Preview after a diff read over the limit, whose error shows in Diff, and shows the error of a read that finds no file in place of the page', async () => {
    const tooLarge = await mountedReportDiff(
      serverWithReportDiff(
        {
          error: {
            code: 'file_too_large',
            message: 'The diff is too large to open.',
            sizeBytes: 6_000_000,
            limitBytes: 5_242_880,
          },
        },
        413,
      ),
    )
    const missing = await mountedReportDiff(
      serverWithReportDiff(
        {
          error: { code: 'file_not_found', message: 'The file is not there.' },
        },
        404,
      ),
    )
    const shells = { tooLarge: standInShell(), missing: standInShell() }
    const pageOf = (shell: ReturnType<typeof standInShell>) =>
      shell.preview({ kind: 'page', frame: pageFrame, kept: false })
    tooLarge.render(pageOf(shells.tooLarge), 'preview')
    await tooLarge.release()
    missing.render(pageOf(shells.missing), 'preview')
    await missing.release()
    const shown = (container: HTMLElement) => ({
      ...seen(container),
      text: bodyText(container),
    })
    const inPreview = {
      tooLarge: shown(tooLarge.view.container),
      missing: shown(missing.view.container),
    }

    tooLarge.render(pageOf(shells.tooLarge), 'diff')

    const nothing = { buttons: [], links: [], rows: 0 }
    expect({
      inPreview,
      tooLargeInDiff: shown(tooLarge.view.container),
      calls: {
        tooLarge: shells.tooLarge.calls,
        missing: shells.missing.calls,
      },
    }).toEqual({
      inPreview: {
        tooLarge: {
          ...nothing,
          frame: true,
          checked: ['Preview'],
          buttons: ['Reload'],
          text: '',
        },
        missing: {
          ...nothing,
          frame: false,
          checked: ['Preview'],
          text: 'This file moved or was deleted',
        },
      },
      tooLargeInDiff: {
        ...nothing,
        frame: false,
        checked: ['Diff'],
        text: 'See this diff in the terminalFiles up to 5 MB open here. This one has 5.7 MB.',
      },
      // No list names the report, so its page waits for the diff reply.
      calls: { tooLarge: ['show', 'stop'], missing: [] },
    })
  })

  it('starts no page and shows no switch while the diff read of a path that Changes leaves out runs, and starts the page at the reply', async () => {
    const { view, render, release } = await mountedReportDiff(
      serverWithReportDiff(reportDiff),
    )
    const { calls, preview } = standInShell()
    const shown = () => {
      const { frame, checked } = seen(view.container)
      return { frame, checked, calls: [...calls] }
    }
    render(preview({ kind: 'page', frame: pageFrame, kept: false }), 'preview')
    const waiting = shown()
    await release()

    expect({ waiting, replied: shown() }).toEqual({
      waiting: { frame: false, checked: [], calls: [] },
      replied: { frame: true, checked: ['Preview'], calls: ['show'] },
    })
  })

  it('starts the page of a path that Changes lists before the diff reply, because its row tells that the file is not deleted', async () => {
    const { view, render } = await mountedReportDiff(
      serverWithReportDiff(reportDiff, 200, true),
    )
    const { calls, preview } = standInShell()
    render(preview({ kind: 'page', frame: pageFrame, kept: false }), 'preview')

    // The diff read is still held.
    const { frame, checked } = seen(view.container)
    expect({ frame, checked, calls }).toEqual({
      frame: true,
      checked: ['Preview'],
      calls: ['show'],
    })
  })
})
