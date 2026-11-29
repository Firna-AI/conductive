// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import { previewsPath } from '../../../shared/previews'
import { byLabel } from '../../../test-support/dom-queries'
import { FakeApiServer } from '../../../test-support/fake-api'
import { FAKE_IDS } from '../../../test-support/fixtures/core'
import { toolFixtures } from '../../../test-support/fixtures/tools'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../../test-support/mount'
import { settle } from '../../test-mount'
import { appPageOf } from '../app-page'
import { bodiesOf } from '../kept-test-kit'
import { previewPortHref } from '../tools/tool-address'
import { currents, openTab } from '../wiring-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace: id } = FAKE_IDS
const listed = toolFixtures().preview.preview

/** The titles of the preview frames of `view`. */
const frameTitles = (view: HTMLElement) =>
  Array.from(view.querySelectorAll('iframe'), (frame) => frame.title)

describe('the launch address of a preview in the app', () => {
  // The list of the fake API holds this preview, of port 3000.
  test('on desktop, the page of a launch address shows the Preview tab of the port of its preview, with no new open', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const page = appPageOf(new URL(listed.url))
    if (page === null) throw new Error('The launch address names no page')
    const tab = previewPortHref(org, id, listed.port)

    const { view, navigation } = await openTab(server, page)
    await settle()

    expect({
      frame: frameTitles(view),
      at: navigation.href(),
      tab: currents(byLabel('Sessions and files', view), tab),
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({
      frame: ['Preview of port 3000'],
      at: tab,
      tab: ['page'],
      opens: [],
    })
  })
})
