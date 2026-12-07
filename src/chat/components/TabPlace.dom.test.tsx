// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { workspaceSessions } from '../../../docs/mockups/src/fixtures/sessions'
import {
  byRole,
  byText,
  queryByRole,
  queryByText,
} from '../../test-support/dom-queries'
import { asMessageField, typeMessage } from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { sessionPaths } from '../../shared/sessions'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import { foldLineLabels, paragraphHeights } from './block-layout-test-kit'
import { layOutChat } from './chat-layout-test-kit'
import { said } from './event-test-kit'
import {
  ended,
  fold,
  mountLongTurn,
  older,
  openFoldOfEndedTurn,
} from './reading-place-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const [shown, other] = workspaceSessions.map((session) => session.title ?? '')
const late = 'Late output while away.'
const answer =
  'The checkout form now suggests addresses. Manual entry still works.'

/** Shows the other session tab, then the tab of the long turn again. */
async function visitOtherTab(meanwhile: () => void = () => {}) {
  await press(byRole('button', other))
  await waitFor(() => !queryByText(older), 'the other session')
  await act(async () => meanwhile())
  await press(byRole('button', shown))
  await waitFor(() => queryByText(older), 'the long turn again')
}

describe('the place of each session tab', () => {
  it('gives back the row that the reader read after another tab showed, also when output came in the meantime', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    await visitOtherTab(() => emit(said('late', late, 'turn-3')))
    await waitFor(() => queryByText(late), 'the output that came')
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)
    expect(chat.scrollTop()).toBeLessThan(0)
  })

  it('gives back the text that the reader read in a long answer after another tab showed, also when a picture above it draws its box again', async () => {
    const { emit, resize } = await mountLongTurn()
    // The paragraphs of a long answer, with a screenshot that came as a
    // picture of 84 px.
    const heights = new Map([
      ['Item 38.', 40],
      ['Screenshot of item 38.', 84],
      ['Item 39.', 40],
      ['Nine exits fit no class.', 40],
      ['Item 40.', 40],
      ['Item 41.', 40],
      ['Item 42.', 40],
    ])
    const text = [...heights.keys()].join('\n\n')
    await act(async () => emit(said('answer-4', text, 'turn-3')))
    await waitFor(() => queryByText('Item 39.'), 'the long answer')
    const chat = layOutChat({ blockHeight: paragraphHeights(heights) })
    await resize()
    chat.read(byText('Nine exits fit no class.'), 100)
    expect(chat.scrollTop()).toBeLessThan(0)

    // The chat that shows again draws the box of 240 px of the screenshot
    // until its read and its decode end, then the picture again.
    await visitOtherTab(() => heights.set('Screenshot of item 38.', 240))
    await resize()
    expect(chat.topOf(byText('Nine exits fit no class.'))).toBe(100)
    heights.set('Screenshot of item 38.', 84)
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(byText('Nine exits fit no class.'))).toBe(100)
  })

  it('gives back the place of the answer when the read paragraph no longer shows after another tab showed', async () => {
    const { emit, resize } = await mountLongTurn()
    const heights = new Map(
      ['Item 38.', 'Item 39.', 'Nine exits fit no class.', 'Item 40.']
        .concat(['Item 41.', 'Item 42.'])
        .map((text) => [text, 40]),
    )
    const text = [...heights.keys()].join('\n\n')
    await act(async () => emit(said('answer-4', text, 'turn-3')))
    await waitFor(() => queryByText('Item 39.'), 'the long answer')
    const chat = layOutChat({ blockHeight: paragraphHeights(heights) })
    await resize()
    chat.read(byText('Nine exits fit no class.'), 100)
    expect(chat.scrollTop()).toBeLessThan(0)

    // The read paragraph draws no box when the chat shows again, as the
    // text of a fold that starts closed again.
    await visitOtherTab(() => heights.delete('Nine exits fit no class.'))
    await resize()
    expect(chat.topOf(byText('Item 39.'))).toBe(60)
  })

  it('shows the line of a fold that starts closed again at the top of the chat, when the reader read in the open fold before another tab showed', async () => {
    const mounted = await mountLongTurn()
    const chat = await openFoldOfEndedTurn(mounted)
    chat.read(byText('Step 12.'), 100)
    expect(chat.scrollTop()).toBeLessThan(0)

    await visitOtherTab()
    await mounted.resize()
    expect(chat.topOf(chat.rowOf(fold))).toBe(100)
  })

  it('shows the line of a fold that starts closed again at the top of the chat, when the top of the chat cut that line under its label before another tab showed', async () => {
    const mounted = await mountLongTurn()
    // The label of each line takes the top 20 px of its 40 px.
    const chat = await openFoldOfEndedTurn(mounted, {
      charactersPerLine: () => 40,
      innerBox: foldLineLabels,
    })
    chat.read(chat.rowOf(fold), 70)
    expect(chat.scrollTop()).toBeLessThan(0)

    await visitOtherTab()
    await mounted.resize()
    expect(chat.topOf(chat.rowOf(fold))).toBe(100)
  })

  it('shows the bottom with the newest output when the reader was at the bottom', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)
    chat.readTheEnd()

    await visitOtherTab(() => emit(said('late', late, 'turn-3')))
    await waitFor(() => queryByText(late), 'the output that came')
    await resize()
    expect(chat.scrollTop()).toBe(0)
  })

  it('shows the bottom when the read row left the chat in the meantime', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf('Step 5.'), 100)

    await visitOtherTab(() => emit(ended('finished', 'turn-3')))
    await waitFor(() => queryByText('16 tool calls, 16 messages'), 'the fold')
    await resize()
    expect(chat.scrollTop()).toBe(0)
  })

  it('gives back the read row when the chat shows again after a page took its place, as a file tab does', async () => {
    const { emit, resize, showPage } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    await showPage(<p>A file tab</p>)
    expect(queryByText(older)).toBeNull()
    await act(async () => emit(said('late', late, 'turn-3')))
    await showPage(null)
    await waitFor(() => queryByText(late), 'the output that came')
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)
  })

  it('keeps the read row of a session whose sent message still waits, when the tab shows again', async () => {
    const { resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    const box = await waitFor(
      () => queryByRole('textbox', 'Message'),
      'the message box',
    )
    typeMessage(asMessageField(box), 'Ship it.')
    await press(byRole('button', 'Send'))
    await waitFor(() => queryByText('Ship it.'), 'the waiting message')
    await resize()
    chat.read(chat.rowOf(older), 100)

    await visitOtherTab()
    await resize()
    expect(queryByText('Ship it.')).not.toBeNull()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)
  })

  it('shows the bottom when the user sends a message after a switch of session tabs', async () => {
    const { resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)
    await visitOtherTab()
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)

    const box = await waitFor(
      () => queryByRole('textbox', 'Message'),
      'the message box',
    )
    typeMessage(asMessageField(box), 'Ship it.')
    await press(byRole('button', 'Send'))
    await waitFor(() => queryByText('Ship it.'), 'the sent message')
    chat.layoutAgain()
    await resize()
    expect(chat.scrollTop()).toBe(0)
  })

  it('forgets the place of a session tab that the user closes, so it opens at the bottom again, and keeps the place of each other tab', async () => {
    const { resize, server } = await mountLongTurn()
    // The fake answers a close and a reopen with its own old record.
    const record = workspaceFixtures().sessions.sessions[1]
    server.json(
      'POST',
      sessionPaths.close(FAKE_IDS.org, FAKE_IDS.workspace, record.id),
      {
        session: { ...record, closedAt: FAKE_TIME },
        eventNumber: server.events.history().throughEventNumber + 1,
      },
    )
    server.json(
      'POST',
      sessionPaths.reopen(FAKE_IDS.org, FAKE_IDS.workspace, record.id),
      {
        session: record,
        eventNumber: server.events.history().throughEventNumber + 2,
      },
    )
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)
    await press(byRole('button', other))
    await waitFor(() => !queryByText(older), 'the other session')
    await resize()
    chat.read(chat.rowOf(answer), 140)
    expect(chat.scrollTop()).toBeLessThan(0)

    await press(byRole('button', shown))
    await waitFor(() => queryByText(older), 'the long turn')

    await press(byRole('button', `Close ${other}`))
    await waitFor(() => !queryByRole('button', other), 'the closed tab')
    await press(byRole('button', 'Session history'))
    await press(await waitFor(() => queryByText(other), 'the history entry'))
    await waitFor(() => !queryByText(older), 'the reopened session')
    await resize()
    expect(chat.scrollTop()).toBe(0)
    await press(byRole('button', shown))
    await waitFor(() => queryByText(older), 'the long turn again')
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)
  })

  it('opens a session that kept no place at the bottom, not at the place of the tab before it', async () => {
    const { resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    await press(byRole('button', other))
    await waitFor(() => !queryByText(older), 'the other session')
    await resize()
    expect(chat.scrollTop()).toBe(0)
  })
})
