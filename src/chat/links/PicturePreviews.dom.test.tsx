// @vitest-environment happy-dom

import { afterEach, describe, expect, test, vi } from 'vitest'
import { agentKey } from '../../shared/transcript/item-keys'
import { press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import { shotAddress } from './picture-test-kit'
import {
  mountStored,
  openedPicture,
  pictureIn,
} from './stored-picture-test-kit'

/** The ID of the item of the answer in the transcript. */
const item = agentKey('turn-1', 'answer-1')

const answer = 'The phone view: ![Phone view](shots/after.png). It fits.'

/** A GIF file of 1 × 1 pixel, as a `data:` address. */
const gifAddress =
  'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='

/**
 * A canvas that draws, in place of the canvas of a browser, which
 * happy-dom does not draw. Each copy notes its size and its format, and
 * gives an address that names the format.
 */
function fakeCanvas() {
  const copies: { width: number; height: number; format: string }[] = []
  const context = { drawImage: () => {}, imageSmoothingQuality: 'low' }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
    function (this: HTMLCanvasElement, format = 'image/png') {
      copies.push({ width: this.width, height: this.height, format })
      return `data:${format};base64,cHJldmlldw==`
    },
  )
  return copies
}

/** Sets the device pixels for each CSS px of the screen. */
function screenDensity(density: number) {
  vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(density)
}

/**
 * An answer with a screenshot whose stored picture the browser draws at
 * `width` × `height`, with `address` as its bytes, while the cloud
 * computer does not run, so a press opens the stored picture.
 */
async function drawnAnswer(width: number, height: number, address: string) {
  const view = await mountStored(<AgentText id={item} text={answer} />, {
    running: false,
    files: true,
  })
  view.near.come()
  await view.stored.answer(0, { status: 'picture', address, drawing: false })
  view.decoded[0]?.draw(width, height)
  const picture = pictureIn(view.container)
  return {
    view,
    picture,
    shown: picture.querySelector('img')?.getAttribute('src'),
    box: {
      width: picture.style.getPropertyValue('--picture-width'),
      ratio: picture.style.getPropertyValue('--picture-ratio'),
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the preview of a picture of an answer', () => {
  test('shows a phone screenshot from a copy at the size of its box on the screen, and a press opens the whole picture', async () => {
    const copies = fakeCanvas()
    screenDensity(3)
    const drawn = await drawnAnswer(1170, 2532, shotAddress)
    await press(drawn.picture)
    // 240 CSS px high at 3 device pixels: 720 pixels high, and
    // 1170 × 720 / 2532 = 332.7 pixels wide.
    expect({
      copies,
      shown: drawn.shown,
      box: drawn.box,
      opened: openedPicture(drawn.view.container)?.picture,
    }).toEqual({
      copies: [{ width: 333, height: 720, format: 'image/webp' }],
      shown: 'data:image/webp;base64,cHJldmlldw==',
      box: { width: '1170px', ratio: '1170 / 2532' },
      opened: shotAddress,
    })
  })

  test('shows a wide picture from a copy as wide as the chat on the screen', async () => {
    const copies = fakeCanvas()
    screenDensity(2)
    // 780 CSS px wide at 2 device pixels: 1560 pixels wide, and
    // 400 × 1560 / 4000 = 156 pixels high.
    await drawnAnswer(4000, 400, shotAddress)
    expect(copies).toEqual([{ width: 1560, height: 156, format: 'image/webp' }])
  })

  test('keeps the bytes of a picture that fits its box, and of a GIF file, which can move', async () => {
    const copies = fakeCanvas()
    screenDensity(2)
    // 480 pixels high fits 240 CSS px at 2 device pixels.
    const fits = await drawnAnswer(600, 480, shotAddress)
    const moves = await drawnAnswer(1170, 2532, gifAddress)
    expect({ copies, fits: fits.shown, moves: moves.shown }).toEqual({
      copies: [],
      fits: shotAddress,
      moves: gifAddress,
    })
  })

  test('keeps the bytes of the picture when the browser cannot draw the copy', async () => {
    screenDensity(3)
    const drawn = await drawnAnswer(1170, 2532, shotAddress)
    expect(drawn.shown).toBe(shotAddress)
  })
})
