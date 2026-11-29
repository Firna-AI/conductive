// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import { routes } from '../../../app/router'
import { requestLines } from '../../../app/test-kit'
import { previewPath, previewsPath } from '../../../shared/previews'
import { byLabel } from '../../../test-support/dom-queries'
import { FakeApiServer } from '../../../test-support/fake-api'
import { FAKE_IDS, FAKE_ORIGIN } from '../../../test-support/fixtures/core'
import { toolFixtures } from '../../../test-support/fixtures/tools'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../../test-support/mount'
import { settle } from '../../test-mount'
import type { Viewport } from '../../ui/viewport'
import { appPageOf } from '../app-page'
import { bodiesOf } from '../kept-test-kit'
import { previewPortHref } from '../tools/tool-address'
import { currents, openTab } from '../wiring-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace: id } = FAKE_IDS
const listed = toolFixtures().preview.preview
const listRead = `GET ${previewsPath(org, id)}`

/** A preview of port 8080 that an agent opened after the list loaded. */
const agentOpened = {
  ...listed,
  id: 'preview-8080',
  port: 8080,
  url: new URL(previewPath(org, id, 'preview-8080'), FAKE_ORIGIN).href,
}

/** The page of the app that the launch address of `preview` opens. */
function pageOf(preview: { url: string }): string {
  const page = appPageOf(new URL(preview.url))
  if (page === null) throw new Error('The launch address names no page')
  return page
}

/** The titles of the preview frames of `view`. */
const frameTitles = (view: HTMLElement) =>
  Array.from(view.querySelectorAll('iframe'), (frame) => frame.title)

/**
 * Opens the chat with the list of the fake API loaded, then lets an agent
 * open `agentOpened`, and goes to the page of its launch address, as a
 * press on its link does.
 */
async function followNewLink(viewport: Viewport) {
  holdAnimationFrames()
  const server = new FakeApiServer()
  const { view, navigation } = await openTab(
    server,
    routes.workspace(org, id),
    {
      viewport,
    },
  )
  await settle()
  server.json('GET', previewsPath(org, id), {
    previews: [listed, agentOpened],
  })
  navigation.push(pageOf(agentOpened))
  await settle()
  return { server, view, navigation }
}

describe('the launch address of a preview in the app', () => {
  // The list of the fake API holds this preview, of port 3000.
  test('on desktop, the page of a launch address shows the Preview tab of the port of its preview, with no new open', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const tab = previewPortHref(org, id, listed.port)

    const { view, navigation } = await openTab(server, pageOf(listed))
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

  test('on desktop, the link of a preview that opened after the list loaded reads the list again and shows its port', async () => {
    const { server, view, navigation } = await followNewLink('desktop')
    const tab = previewPortHref(org, id, agentOpened.port)

    expect({
      frame: frameTitles(view).includes('Preview of port 8080'),
      at: navigation.href(),
      reads: requestLines(server).filter((line) => line === listRead).length,
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({ frame: true, at: tab, reads: 2, opens: [] })
  })

  test('on a phone, the link of a preview that opened after the list loaded reads the list again and shows that preview', async () => {
    const { server, view } = await followNewLink('phone')
    const page = pageOf(agentOpened)

    expect({
      tab: currents(view, page),
      reads: requestLines(server).filter((line) => line === listRead).length,
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({ tab: ['page'], reads: 2, opens: [] })
  })
})
