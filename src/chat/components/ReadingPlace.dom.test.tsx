// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  byRole,
  byText,
  queryByRole,
  queryByText,
} from '../../test-support/dom-queries'
import { fakeUsers } from '../../test-support/fixtures/core'
import { asMessageField, typeMessage } from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { paragraphHeights } from './block-layout-test-kit'
import { layOutChat } from './chat-layout-test-kit'
import { said } from './event-test-kit'
import {
  ended,
  fold,
  message,
  mountLongTurn,
  older,
} from './reading-place-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the place of the reader in the chat', () => {
  it('keeps an older message in place when a long turn ends and folds while the reader reads higher up, and keeps the newest message in view at the bottom', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    await act(async () => emit(ended('finished', 'turn-3')))
    await waitFor(() => queryByText(fold), 'the fold of the long turn')
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)

    chat.readTheEnd()
    const next = { ...message, id: 'ask-4', text: 'Thanks.' }
    await act(async () => emit({ type: 'message.accepted', message: next }))
    await waitFor(() => queryByText('Thanks.'), 'the newest message')
    chat.layoutAgain()
    await resize()
    expect([chat.scrollTop(), chat.topOf(chat.rowOf('Thanks.'))]).toEqual([
      0, 180,
    ])
  })

  it('keeps the scroll of the reader that comes in the same frame as new output, before the observer of sizes hears of the output', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    await act(async () => emit(said('late', 'Late output.', 'turn-3')))
    await waitFor(() => queryByText('Late output.'), 'the output')
    chat.scrollBy(-30)
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(130)
  })

  it('keeps the line of the fold in place when the row that the reader reads folds away', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf('Step 5.'), 100)

    await act(async () => emit(ended('finished', 'turn-3')))
    await waitFor(() => queryByText(fold), 'the fold of the long turn')
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(chat.rowOf(fold))).toBe(100)
  })

  it('keeps the text that the reader reads in place when a picture above or below it in the same answer changes its size', async () => {
    const { emit, resize } = await mountLongTurn()
    // The paragraphs of a long answer. Each screenshot first takes the
    // 240 px of the box of a picture whose read runs.
    const heights = new Map([
      ['Item 38.', 40],
      ['Screenshot of item 38.', 240],
      ['Item 39.', 40],
      ['Nine exits fit no class.', 40],
      ['Screenshot of item 39.', 240],
    ])
    const answer = [...heights.keys()].join('\n\n')
    await act(async () => emit(said('answer-4', answer, 'turn-3')))
    await waitFor(() => queryByText('Item 39.'), 'the long answer')
    const chat = layOutChat({ blockHeight: paragraphHeights(heights) })
    await resize()
    chat.read(byText('Item 39.'), 100)

    // The screenshot above the view, in the same answer, shows as a
    // picture of 84 px.
    heights.set('Screenshot of item 38.', 84)
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(byText('Item 39.'))).toBe(100)

    // The screenshot under the read text shows as a picture of 120 px.
    heights.set('Screenshot of item 39.', 120)
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(byText('Item 39.'))).toBe(100)
  })

  it('keeps the read line in place when the chat gets narrower and the text of the answer wraps again at the same height', async () => {
    const { emit, resize } = await mountLongTurn()
    const text = 'Sixty characters of one paragraph wrap on lines of twenty...'
    const heights = new Map([
      ['Item 38.', 40],
      [text, 80],
      ['Item 40.', 40],
      ['Item 41.', 40],
      ['Item 42.', 40],
    ])
    const answer = [...heights.keys()].join('\n\n')
    await act(async () => emit(said('answer-4', answer, 'turn-3')))
    await waitFor(() => queryByText('Item 40.'), 'the long answer')
    let [width, perLine] = [600, 20]
    const chat = layOutChat({
      blockHeight: paragraphHeights(heights),
      width: () => width,
      charactersPerLine: () => perLine,
    })
    await resize()
    // The top of the chat cuts the paragraph under its first line, at the
    // character 20 that starts its second line.
    chat.read(byText(text), 80)
    expect(chat.scrollTop()).toBeLessThan(0)

    // Nine characters fit on a line, so the character 20 starts the third
    // line, and the paragraph keeps its height.
    ;[width, perLine] = [270, 9]
    await resize()
    const node = byText(text).firstChild
    if (!(node instanceof Text)) throw new Error('The paragraph has no text')
    const range = document.createRange()
    range.setStart(node, 20)
    range.setEnd(node, 21)
    expect(range.getBoundingClientRect().top).toBe(100)
  })

  it('shows the bottom when the user sends a message while reading higher up, and keeps the read row for a message of another member', async () => {
    const { emit, resize } = await mountLongTurn()
    const chat = layOutChat()
    await resize()
    chat.read(chat.rowOf(older), 100)

    const teammate = {
      ...message,
      id: 'ask-4',
      text: 'The teammate asks too.',
      sender: fakeUsers[1],
    }
    await act(async () => emit({ type: 'message.accepted', message: teammate }))
    await waitFor(() => queryByText(teammate.text), 'the teammate message')
    chat.layoutAgain()
    await resize()
    expect(chat.topOf(chat.rowOf(older))).toBe(100)
    expect(chat.scrollTop()).toBeLessThan(0)

    const box = await waitFor(
      () => queryByRole('textbox', 'Message'),
      'the message box',
    )
    typeMessage(asMessageField(box), 'Ship it.')
    await press(byRole('button', 'Send'))
    await waitFor(() => queryByText('Ship it.'), 'the sent message')
    chat.layoutAgain()
    await resize()
    // The Working row of the running turn shows under the sent message.
    expect(chat.scrollTop()).toBe(0)
    expect(chat.topOf(chat.rowOf('Ship it.'))).toBe(140)
  })
})
