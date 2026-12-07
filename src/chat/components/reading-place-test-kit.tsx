import { act, useState, type ReactNode } from 'react'
import { vi } from 'vitest'
import { createApiClient } from '../../app/api/client'
import type { WorkspaceEvent } from '../../shared/events'
import { byText, queryByText } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import {
  holdAnimationFrames,
  mount,
  press,
  waitFor,
} from '../../test-support/mount'
import type { SubscribeToWorkspace } from '../stream/workspace-stream'
import { WorkspaceChat } from '../WorkspaceChat'
import { rowFoldBlocks } from './block-layout-test-kit'
import { layOutChat } from './chat-layout-test-kit'
import { ended, said, turn, update } from './event-test-kit'

// The long turn of the chat, for the tests of the reader's place. happy-dom
// lays out nothing, and its ResizeObserver never calls back. The browser
// layout of the chat is in `chat-layout-test-kit.ts`.

export const { message } = workspaceFixtures()
export const older = 'Now the postcode field.'
export const fold = '16 tool calls, 16 messages'
export { ended }

/** A member message, and the start of the turn that takes it. */
function asks(id: string, text: string, turnId: string): WorkspaceEvent[] {
  return [
    { type: 'message.accepted', message: { ...message, id, text } },
    {
      ...turn,
      turnId,
      type: 'turn.started',
      senderId: message.sender.id,
      choice: message.choice,
      startedAt: FAKE_TIME,
      messageIds: [id],
    },
  ]
}

/** The recorded turn, a short turn, and a long turn of 16 steps that runs. */
const turns: WorkspaceEvent[] = [
  ...asks('ask-2', older, 'turn-2'),
  said('answer-2', 'The postcode field suggests too.', 'turn-2'),
  ended('finished', 'turn-2'),
  ...asks('ask-3', 'Add tests for each field.', 'turn-3'),
  ...Array.from({ length: 16 }, (_, step): WorkspaceEvent[] => [
    said(`step-${step}`, `Step ${step + 1}.`, 'turn-3'),
    {
      ...update(`call-${step}`, `npm test -- field-${step}`, 0),
      turnId: 'turn-3',
    },
  ]).flat(),
  said('answer-3', 'Each field has its tests.', 'turn-3'),
]

/**
 * A stand-in for `ResizeObserver`, which happy-dom never calls back. The
 * function that it gives calls each observer as a browser does after a
 * layout.
 */
export function stubResizes() {
  const observers = new Set<{
    callback: ResizeObserverCallback
    self: ResizeObserver
  }>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly entry
      constructor(callback: ResizeObserverCallback) {
        this.entry = { callback, self: this as unknown as ResizeObserver }
        observers.add(this.entry)
      }
      observe() {}
      unobserve() {}
      disconnect() {
        observers.delete(this.entry)
      }
    },
  )
  return () =>
    act(async () => {
      for (const { callback, self } of observers) callback([], self)
    })
}

/**
 * Mounts the chat of the long turn with a stand-in for `ResizeObserver`.
 * `resize` calls each observer as a browser does after a layout, and `emit`
 * sends a later event of the workspace. `showPage` shows a page in place of
 * the chat of the session, as a file tab does, and null shows the chat.
 */
export async function mountLongTurn() {
  holdAnimationFrames()
  const resize = stubResizes()
  const server = new FakeApiServer({ conversation: 'history' })
  const emit = (event: WorkspaceEvent) =>
    server.events.emit({
      workspaceId: FAKE_IDS.workspace,
      eventNumber: server.events.history().throughEventNumber + 1,
      occurredAt: FAKE_TIME,
      event,
    })
  for (const event of turns) emit(event)
  const subscribe: SubscribeToWorkspace = (_target, after, listener) =>
    server.events.subscribe(after, (message) => listener.message(message))
  const client = createApiClient(server.fetch)
  let setPage: (page: ReactNode) => void = () => {}
  function Host() {
    const [page, set] = useState<ReactNode>(null)
    setPage = set
    return (
      <WorkspaceChat
        client={client}
        content={page}
        orgId={FAKE_IDS.org}
        subscribe={subscribe}
        viewport="desktop"
        workspaceId={FAKE_IDS.workspace}
      />
    )
  }
  await mount(<Host />)
  await waitFor(() => queryByText('Each field has its tests.'), 'the long turn')
  const showPage = (page: ReactNode) => act(async () => setPage(page))
  return { emit, resize, showPage, server }
}

/**
 * Ends the long turn of `mounted` under four newer messages, lays the chat out
 * with the line and the steps of its fold, and opens the fold, as a click
 * on its line does. `layout` adds options of `layOutChat`.
 */
export async function openFoldOfEndedTurn(
  mounted: Awaited<ReturnType<typeof mountLongTurn>>,
  layout: Parameters<typeof layOutChat>[0] = {},
) {
  await act(async () => mounted.emit(ended('finished', 'turn-3')))
  for (const id of ['ask-4', 'ask-5', 'ask-6', 'ask-7']) {
    const asked = { ...message, id, text: `Message ${id}.` }
    await act(async () =>
      mounted.emit({ type: 'message.accepted', message: asked }),
    )
  }
  await waitFor(() => queryByText('Message ask-7.'), 'the newer messages')
  const chat = layOutChat({
    blockHeight: rowFoldBlocks,
    width: () => 600,
    ...layout,
  })
  await mounted.resize()
  await press(byText(fold))
  await mounted.resize()
  return chat
}
