// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeDecoder } from '../../files/page/picture-test-kit'
import { byText } from '../../test-support/dom-queries'
import { MOUNTED_TEST_TIMEOUT } from '../../test-support/mount'
import {
  fakeNearView,
  fakeReader,
  shotAddress,
} from '../links/picture-test-kit'
import { layOutChat } from './chat-layout-test-kit'
import {
  answerBlocks,
  iconBox,
  mountAnswer,
  newer,
  shotLink,
  shotPath,
} from './picture-place-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/**
 * The views, the reads, and the decodes of the pictures of the chat. Each
 * call of `come` makes the pictures near the view come: each read that
 * waits gives the bytes of a picture, and the browser draws each of them.
 */
function pictureKit() {
  const near = fakeNearView()
  const decoded = fakeDecoder()
  const pictures = fakeReader()
  let [answered, drawn] = [0, 0]
  return {
    reader: pictures.reader,
    async come() {
      near.come()
      for (; answered < pictures.reads.length; answered += 1) {
        const picture = { status: 'picture', address: shotAddress } as const
        await pictures.answer(answered, picture)
      }
      for (; drawn < decoded.length; drawn += 1) decoded[drawn].draw(1280, 448)
    },
  }
}

describe('the place of the reader around the pictures of an answer', () => {
  it('keeps the text under a picture in place when the top of the chat cuts the box of the picture as the picture comes, also after another tab showed', async () => {
    const pictures = pictureKit()
    const text = [
      'Item 38.',
      `![Item 39a](${shotPath('after')})`,
      'Nine exits fit no class.',
      'Item 40.',
      'Item 41.',
      'Item 42.',
    ].join('\n\n')
    const chat = await mountAnswer(text, pictures.reader)
    const layout = layOutChat({ blockHeight: answerBlocks, innerBox: iconBox })
    await chat.resize()
    // The top of the chat cuts the box of the picture 40 px above its end.
    layout.read(byText('Nine exits fit no class.'), 140)
    expect(layout.scrollTop()).toBeLessThan(0)

    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    expect(layout.topOf(byText('Nine exits fit no class.'))).toBe(140)

    // The chat that shows again draws the box, then the picture again.
    await chat.showTab(false)
    await chat.showTab(true)
    await chat.resize()
    expect(layout.topOf(byText('Nine exits fit no class.'))).toBe(140)
    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    expect(layout.topOf(byText('Nine exits fit no class.'))).toBe(140)
  })

  it('keeps a picture that the top of the chat cuts in place when it and a picture above it come together at the end of an answer, then the message that shows under it, also after another tab showed', async () => {
    const pictures = pictureKit()
    const text = [
      'Item 38.',
      `![Item 38a](${shotPath('before')})`,
      'Item 39.',
      `![Item 39a](${shotPath('after')})`,
    ].join('\n\n')
    const chat = await mountAnswer(text, pictures.reader)
    const layout = layOutChat({ blockHeight: answerBlocks, innerBox: iconBox })
    await chat.resize()
    // The top of the chat cuts the box of the lower picture 40 px under its
    // top, and the box fills the view, so nothing shows under it.
    layout.read(shotLink('after'), 60)
    expect(layout.scrollTop()).toBeLessThan(0)

    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    const tops = () => [shotLink('after'), byText(newer[0])].map(layout.topOf)
    expect(tops()).toEqual([60, 144])

    // The next message shows under the picture that came, so it holds the
    // place while each picture draws its box again.
    await chat.showTab(false)
    await chat.showTab(true)
    await chat.resize()
    expect(layout.topOf(byText(newer[0]))).toBe(144)
    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    expect(tops()).toEqual([60, 144])
  })

  it('keeps the next message in place when the top of the chat cuts the last picture of an answer deeper than the picture comes, also after another tab showed', async () => {
    const pictures = pictureKit()
    const text = [
      'Item 38.',
      `![Item 38a](${shotPath('before')})`,
      'Item 39.',
      `![Item 39a](${shotPath('after')})`,
    ].join('\n\n')
    const chat = await mountAnswer(text, pictures.reader)
    const layout = layOutChat({ blockHeight: answerBlocks, innerBox: iconBox })
    await chat.resize()
    // The top of the chat cuts the box of the last picture 160 px under its
    // top, and the picture comes 84 px high. The next message shows 80 px
    // under the top of the chat.
    layout.read(shotLink('after'), -60)
    expect(layout.topOf(byText(newer[0]))).toBe(180)

    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    const tops = () => [byText(newer[0]), shotLink('after')].map(layout.topOf)
    expect(tops()).toEqual([180, 96])

    await chat.showTab(false)
    await chat.showTab(true)
    await chat.resize()
    expect(layout.topOf(byText(newer[0]))).toBe(180)
    await pictures.come()
    layout.layoutAgain()
    await chat.resize()
    expect(tops()).toEqual([180, 96])
  })
})
