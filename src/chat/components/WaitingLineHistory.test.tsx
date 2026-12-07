import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { chatHistoryPath } from '../../shared/events'
import { sessionsPath } from '../../shared/sessions'
import type { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import { otherSession, waitingWatch } from '../../test-support/recorded-watches'
import { PopoverChat } from '../explain/PopoverChat'
import type { ChatController } from '../state/controller'
import { renderChat, sessionMarkup, TestClock, textOf } from './render-test-kit'

const { org, workspace: ws } = FAKE_IDS
const debounce = 'debounce'
const history = chatHistoryPath(org, ws, debounce)
const failure = {
  error: { code: 'internal_error', message: 'The server is busy.' },
}

/**
 * The session list, in which the session Debounce waits for a turn of a
 * session of another workspace, so its record names the watch before its
 * history loads.
 */
function listWaiting(server: FakeApiServer) {
  const { sessions } = workspaceFixtures()
  const watch = waitingWatch('cart-watch', otherSession)
  server.json('GET', sessionsPath(org, ws), {
    ...sessions,
    sessions: sessions.sessions.map((session) =>
      session.id === debounce
        ? { ...session, waitingWatches: [watch] }
        : session,
    ),
  })
}

/**
 * The text of the chat of Debounce in its tab and in the popover. The
 * chip of the watched session shows as its address here, because the
 * chats render without the links of the workspace screen.
 */
function chats(controller: ChatController) {
  const popover = renderToStaticMarkup(
    <TestClock>
      <PopoverChat
        controller={controller}
        explanation={false}
        mobile={false}
        onOpenSession={() => {}}
        onRetry={() => {}}
        onSend={() => {}}
        readOnly={false}
        sessionId={debounce}
        snapshot={controller.getSnapshot()}
      />
    </TestClock>,
  )
  return {
    tab: textOf(sessionMarkup(controller, { onConnectAgent: () => {} })),
    popover: textOf(popover),
  }
}

describe('the waiting line of a session whose history did not load', () => {
  it('shows under Loading earlier messages, in the tab and in the popover, while the first page of the history loads', async () => {
    const { chat } = await renderChat({
      hold: (request) => request.url.endsWith(history),
      setup: listWaiting,
    })
    const selected = chat.controller.select(debounce)
    await vi.waitFor(() => expect(chat.held).toHaveLength(1), {
      timeout: 10_000,
    })
    const loading = chats(chat.controller)
    chat.held.splice(0, 1)[0]()
    await selected

    const shown = expect.stringMatching(
      /^ Loading earlier messages Waiting for a turn in \S+ /,
    )
    expect(loading).toEqual({ tab: shown, popover: shown })
  })

  it('shows above the notice of the failed history with Try again, in the tab and in the popover', async () => {
    const { chat } = await renderChat({
      setup: (server) => {
        listWaiting(server)
        server.json('GET', history, failure, 500)
      },
    })
    await chat.controller.select(debounce)

    const shown = expect.stringMatching(
      /^ Waiting for a turn in \S+ Earlier messages didn't load Try again /,
    )
    expect(chats(chat.controller)).toEqual({ tab: shown, popover: shown })
  })
})
