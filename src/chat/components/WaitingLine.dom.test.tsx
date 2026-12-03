// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { routes } from '../../app/router'
import type { ChatEvent } from '../../shared/chat-events'
import type { Session } from '../../shared/generated/Session'
import type { Workspace } from '../../shared/generated/Workspace'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import { holdAnimationFrames, mount, waitFor } from '../../test-support/mount'
import type { RecordedChatScenario } from '../../test-support/recorded-chat'
import { wakeNotice } from '../../test-support/recorded-watches'
import type { ChatController } from '../state/controller'
import { chatFor } from '../state/test-kit'
import { WorkspaceChatView } from '../WorkspaceChat'
import { rowKeyAttribute } from './chat-place'

const { org, workspace: own, session } = FAKE_IDS
const fixtures = workspaceFixtures()
const { message } = fixtures
const cart = { workspaceId: 'fix-cart-flake', sessionId: 'debounce' }

/** A workspace of the list of the org, which the chips of the chat find. */
function listed(workspaceId: string): Workspace {
  const found = fixtures.workspaces.workspaces.find(
    (item) => item.id === workspaceId,
  )
  if (!found) throw new Error(`The fake list has no workspace ${workspaceId}.`)
  return found
}

/** The chips of the two watched sessions, as a screen reader hears them. */
const title = 'Debounce the address lookups to 250 ms'
const ownChip = `W-${listed(own).number} Session ${title}, Ready to merge, Ready`
const cartChip = `W-${listed(cart.workspaceId).number} Session ${title}, Checks running, Working`
const waitingForOwn = `Waiting for a turn in ${ownChip}`

/** The time of the chat: 1m 40s after each recorded turn started. */
const clock = { now: () => FAKE_TIME + 100_000 }

/** The working line, whose words and time are two parts with no space. */
const working = 'Working1m 40s'

/** The running turn of the chats that wait during a turn, and of a wake. */
const turn3 = { sessionId: session, turnId: 'turn-3' }

const isSend = (request: Request) =>
  request.method === 'POST' && request.url.endsWith('/messages')

/**
 * The chat of the shown session in `conversation` on a computer, once the
 * chips can name the watched sessions. `hold` keeps the requests that it
 * picks waiting.
 */
async function mountChat(
  conversation: RecordedChatScenario,
  hold?: (request: Request) => boolean,
) {
  holdAnimationFrames()
  const chat = chatFor({ conversation, hold })
  await chat.controller.start()
  const { container } = await mount(
    <WorkspaceChatView
      clock={clock}
      controller={chat.controller}
      viewport="desktop"
    />,
  )
  await waitFor(
    () => chat.controller.workspaceList.workspaces.get(),
    'the workspace list that the chips find',
  )
  return { chat, container }
}

/** The text of each row of the chat in order, as a screen reader hears it. */
function rows(root: HTMLElement): string[] {
  return Array.from(
    root.querySelectorAll(`[${rowKeyAttribute}]`),
    (row) => row.textContent ?? '',
  )
}

/**
 * Each line of a watch in the chat, found by its bell icon: a waiting line
 * or a wake line, with the page that its chip opens.
 */
function watchLines(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll('.lucide-bell, .lucide-bell-ring'),
    (icon) => {
      const line = icon.parentElement
      return {
        text: line?.textContent ?? '',
        opens: Array.from(line?.querySelectorAll('a') ?? [], (chip) =>
          chip.getAttribute('href'),
        ),
      }
    },
  )
}

/**
 * The record of the shown session as the Worker sends it after the wake or
 * a Stop of its watch: with no list of watches that wait, and with the
 * fields of `more`, such as the turn that still runs.
 */
function recordWithoutWatches(
  controller: ChatController,
  more: Partial<Session> = {},
): ChatEvent {
  const record = controller
    .getSnapshot()
    .sessions.find((item) => item.id === session)
  if (!record) throw new Error(`The session ${session} is not open.`)
  const next = { ...record, ...more }
  delete next.waitingWatches
  return { type: 'session.updated', session: next }
}

describe('the waiting line of a watch', () => {
  it('shows a line with the chip of the watched session for each watch that waits, in the order of the record, below the last item of the chat', async () => {
    const { chat, container } = await mountChat('wake-waiting-two')
    await waitFor(
      () =>
        chat.controller.sessionReads.getSnapshot()[cart.workspaceId]?.state ===
        'ready',
      'the read of the sessions of the other workspace',
    )

    expect(watchLines(container)).toEqual([
      { text: waitingForOwn, opens: [routes.session(org, own, 'debounce')] },
      {
        text: `Waiting for a turn in ${cartChip}`,
        opens: [routes.session(org, cart.workspaceId, 'debounce')],
      },
    ])
    // The end of the turn that set the watches is the last item of the chat.
    expect(rows(container).slice(-3)).toEqual([
      '18s',
      waitingForOwn,
      `Waiting for a turn in ${cartChip}`,
    ])
  })

  it('moves below a message that the member sends, while its send waits and once the stream shows it', async () => {
    const { chat, container } = await mountChat('wake-waiting', isSend)
    const text = 'Also add a test for an address without a postcode.'
    chat.controller.setDraft(session, text)
    const sending = chat.controller.send(session)
    await waitFor(() => chat.held.length === 1, 'the send of the message')
    const whileSending = rows(container).slice(-2)
    chat.held.splice(0, 1)[0]()
    await act(() => sending)
    const accepted: ChatEvent = {
      type: 'message.accepted',
      message: { ...message, id: 'client-1', text, state: 'queued' },
    }
    act(() => chat.emit(accepted))

    expect({
      whileSending,
      shown: rows(container).slice(-2),
      pending: chat.controller.getSnapshot().sessionStates[session]?.pending,
    }).toEqual({
      whileSending: [text, waitingForOwn],
      shown: [text, waitingForOwn],
      pending: [],
    })
  })

  it('goes away at the wake, and the wake line shows in its place before the record that leaves the watch out arrives', async () => {
    const { chat, container } = await mountChat('wake-waiting')
    const waiting = rows(container).slice(-2)
    const notice = wakeNotice('debounce-watch', turn3.turnId, 'finished')
    const wakeLine = {
      text: `A turn finished in ${ownChip}`,
      opens: [routes.session(org, own, 'debounce')],
    }
    // The Worker sends the wake and the new record in two messages, and a
    // dropped connection can hold the record back.
    act(() => chat.emit(notice))
    const woken = {
      lines: watchLines(container),
      end: rows(container).slice(-2),
    }
    act(() => chat.emit(recordWithoutWatches(chat.controller)))
    act(() =>
      chat.emit({
        ...turn3,
        type: 'turn.started',
        senderId: message.sender.id,
        choice: message.choice,
        startedAt: FAKE_TIME,
        messageIds: [notice.messageId],
      }),
    )

    expect({
      waiting,
      woken,
      lines: watchLines(container),
      end: rows(container).slice(-3),
    }).toEqual({
      waiting: ['18s', waitingForOwn],
      woken: { lines: [wakeLine], end: ['18s', wakeLine.text] },
      lines: [wakeLine],
      end: ['18s', wakeLine.text, working],
    })
  })

  it('sits above the working line of a turn that runs, and a Stop of that turn removes it and shows no line for the watch', async () => {
    const { chat, container } = await mountChat('wake-waiting-during-turn')
    const running = rows(container).slice(-2)
    act(() => {
      chat.emit({
        ...turn3,
        type: 'turn.stop-requested',
        requestedById: message.sender.id,
      })
      // The Stop drops the wake while the turn still runs.
      chat.emit(
        recordWithoutWatches(chat.controller, {
          activeTurnId: turn3.turnId,
          activeTurnStartedAt: FAKE_TIME,
        }),
      )
      chat.emit({
        ...turn3,
        type: 'turn.completed',
        state: 'stopped',
        durationMs: 100_000,
        files: [],
        omittedFileCount: 0,
        userMessageIds: ['postcode-ask'],
      })
    })

    expect({
      running,
      stopped: rows(container).slice(-1),
      lines: watchLines(container),
    }).toEqual({
      running: [waitingForOwn, working],
      stopped: ['You stopped the agent'],
      lines: [],
    })
  })
})
