// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import { routes } from '../../../app/router'
import { requestLines } from '../../../app/test-kit'
import type { Preview } from '../../../shared/generated/Preview'
import {
  previewPath,
  previewsPath,
  previewStatePath,
} from '../../../shared/previews'
import { byLabel } from '../../../test-support/dom-queries'
import { FakeApiServer } from '../../../test-support/fake-api'
import {
  FAKE_IDS,
  FAKE_ORIGIN,
  FAKE_TIME,
  fakeUser,
} from '../../../test-support/fixtures/core'
import { toolFixtures } from '../../../test-support/fixtures/tools'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../../test-support/mount'
import { click, settle } from '../../test-mount'
import type { Viewport } from '../../ui/viewport'
import { appPageOf } from '../app-page'
import { bodiesOf, emit } from '../kept-test-kit'
import { previewPortHref, toolHref } from '../tools/tool-address'
import { currents, openTab } from '../wiring-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace: id, session: sessionId } = FAKE_IDS
const listed = toolFixtures().preview.preview

/** A preview of port 8080 that an agent opened after the list loaded. */
const agentOpened = {
  ...listed,
  id: 'preview-8080',
  port: 8080,
  url: new URL(previewPath(org, id, 'preview-8080'), FAKE_ORIGIN).href,
}

/** The Preview tool page of `agentOpened`, which its link opens. */
const agentPage = toolHref(org, id, 'preview', agentOpened.id)

/** The read of the state of `agentOpened`, as a request line. */
const stateRead = `GET ${previewStatePath(org, id, agentOpened.id)}`
const listRead = `GET ${previewsPath(org, id)}`

/** How often the app read the list and the state of `agentOpened`. */
function readsOf(server: FakeApiServer) {
  const lines = requestLines(server)
  return {
    lists: lines.filter((line) => line === listRead).length,
    states: lines.filter((line) => line === stateRead).length,
  }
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

/** Emits an agent answer with `text` in the chat of the workspace. */
function answer(server: FakeApiServer, text: string) {
  const turn = { sessionId, turnId: 'preview-turn' }
  emit(server, {
    ...turn,
    type: 'turn.started',
    senderId: fakeUser.id,
    choice: { agent: 'claude', model: 'Opus 5.5', effort: 'high', fast: false },
    startedAt: FAKE_TIME,
    messageIds: [],
  })
  emit(server, {
    ...turn,
    type: 'assistant.completed',
    messageId: 'preview-answer',
    text,
    userMessageIds: [],
  })
}

/**
 * Opens the chat with the list of the fake API loaded, which lacks
 * `agentOpened`. Then an agent gives the launch address of `agentOpened` in
 * an answer, and the member presses that link. The fake API answers the
 * read of its state with `state`, and an open with `opens` when given.
 * `link` gives the words and the target of the link before the press.
 */
async function followLink(
  viewport: Viewport,
  state: { body: unknown; status?: number },
  opens?: Preview,
) {
  holdAnimationFrames()
  const server = new FakeApiServer()
  const { view, navigation } = await openTab(
    server,
    routes.workspace(org, id),
    { viewport },
  )
  await settle()
  const path = previewStatePath(org, id, agentOpened.id)
  server.json('GET', path, state.body, state.status)
  if (opens) server.json('POST', previewsPath(org, id), { preview: opens }, 201)
  answer(server, `Open [the new preview](${agentOpened.url}).`)
  await settle()
  // A missing link fails the assertion of `link`, not this lookup.
  const press = view.querySelector<HTMLAnchorElement>(`a[href="${agentPage}"]`)
  const link = press && {
    text: press.textContent,
    target: press.getAttribute('target'),
  }
  if (press) click(press)
  await settle()
  return { server, view, navigation, link }
}

const sameWindow = { text: 'the new preview', target: null }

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

  test('on desktop, a press on the link of a preview that opened after the list loaded reads its state and shows its port', async () => {
    const { server, view, navigation, link } = await followLink('desktop', {
      body: { state: 'open', preview: agentOpened },
    })

    expect({
      link,
      frame: frameTitles(view).includes('Preview of port 8080'),
      at: navigation.href(),
      reads: readsOf(server),
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({
      link: sameWindow,
      frame: true,
      at: previewPortHref(org, id, agentOpened.port),
      reads: { lists: 1, states: 1 },
      opens: [],
    })
  })

  test('on a phone, a press on the link of a preview that opened after the list loaded reads its state and shows that preview', async () => {
    const { server, view, link } = await followLink('phone', {
      body: { state: 'open', preview: agentOpened },
    })

    expect({
      link,
      tab: currents(view, agentPage),
      reads: readsOf(server),
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({
      link: sameWindow,
      tab: ['page'],
      reads: { lists: 1, states: 1 },
      opens: [],
    })
  })

  test('on desktop, a press on the link of an ended preview shows the Preview tab of its port, which opens a new preview', async () => {
    const reopened = { ...agentOpened, id: 'preview-8080-new' }
    const { server, navigation } = await followLink(
      'desktop',
      { body: { state: 'ended', port: 8080 } },
      reopened,
    )

    expect({
      at: navigation.href(),
      opens: await bodiesOf(server, 'POST', previewsPath(org, id), 0),
    }).toEqual({
      at: previewPortHref(org, id, 8080),
      opens: [{ port: 8080 }],
    })
  })

  test('on desktop, a press on the link of a preview that the workspace never had shows the Preview tool', async () => {
    const { navigation } = await followLink('desktop', {
      body: { error: { code: 'preview_not_found', message: 'Gone.' } },
      status: 404,
    })

    expect(navigation.href()).toBe(toolHref(org, id, 'preview'))
  })
})
