// @vitest-environment happy-dom

import { afterEach, describe, expect, test, vi } from 'vitest'
import { gif, jpeg, png } from '../../files/page/picture-test-kit'
import { press } from '../../test-support/mount'
import {
  animatedPngAddress,
  copyOf,
  drawnAnswer,
  fakeCanvas,
  pictureBoxWidth,
  screenDensity,
} from './picture-preview-test-kit'
import { openedPicture } from './stored-picture-test-kit'

const pngAddress = `data:image/png;base64,${png}`
const jpegAddress = `data:image/jpeg;base64,${jpeg}`
const gifAddress = `data:image/gif;base64,${gif}`

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the preview of a picture of an answer', () => {
  test('shows a phone screenshot from a copy at the size of its box on the screen, frees the canvas, and a press opens the whole picture', async () => {
    const canvas = fakeCanvas()
    screenDensity(3)
    pictureBoxWidth(358)
    const drawn = await drawnAnswer(1170, 2532, pngAddress)
    await press(drawn.picture)
    // 240 CSS px high at 3 device pixels: 720 pixels high, and
    // 1170 × 720 / 2532 = 332.7 pixels wide.
    expect({
      copy: copyOf(drawn.shown),
      box: drawn.box,
      opened: openedPicture(drawn.view.container)?.picture,
      kept: canvas.kept(),
    }).toEqual({
      copy: {
        format: 'image/webp',
        drawn: { source: pngAddress, width: 333, height: 720 },
      },
      box: { width: '1170px', ratio: '1170 / 2532' },
      opened: pngAddress,
      kept: 0,
    })
  })

  test('fits the copy of a wide picture to the width of its box on a phone', async () => {
    fakeCanvas()
    screenDensity(3)
    pictureBoxWidth(358)
    const drawn = await drawnAnswer(1920, 720, pngAddress)
    // 358 CSS px wide at 3 device pixels: 1074 pixels wide, and
    // 720 × 1074 / 1920 = 402.75 pixels high.
    expect(copyOf(drawn.shown)).toEqual({
      format: 'image/webp',
      drawn: { source: pngAddress, width: 1074, height: 403 },
    })
  })

  test('takes the width of the chat while the box of the picture has no size', async () => {
    fakeCanvas()
    screenDensity(2)
    const drawn = await drawnAnswer(4000, 400, pngAddress)
    // 780 CSS px wide at 2 device pixels: 1560 pixels wide, and
    // 400 × 1560 / 4000 = 156 pixels high.
    expect(copyOf(drawn.shown)).toEqual({
      format: 'image/webp',
      drawn: { source: pngAddress, width: 1560, height: 156 },
    })
  })

  test('shows a JPEG picture from a JPEG copy', async () => {
    fakeCanvas()
    screenDensity(1)
    pictureBoxWidth(358)
    const drawn = await drawnAnswer(2000, 3000, jpegAddress)
    // 240 CSS px high at 1 device pixel, and 2000 × 240 / 3000 = 160.
    expect(copyOf(drawn.shown)).toEqual({
      format: 'image/jpeg',
      drawn: { source: jpegAddress, width: 160, height: 240 },
    })
  })

  test('keeps the bytes of a picture that fits its box, and of a picture that can move', async () => {
    fakeCanvas()
    screenDensity(2)
    pictureBoxWidth(358)
    const moving = animatedPngAddress()
    // 70,000 bytes of text before the animation, past the first 64 KiB.
    const movingLate = animatedPngAddress(70_000)
    // 480 pixels high fits 240 CSS px at 2 device pixels.
    const fits = await drawnAnswer(600, 480, pngAddress)
    const gifFile = await drawnAnswer(1170, 2532, gifAddress)
    const animated = await drawnAnswer(1170, 2532, moving)
    const animatedLate = await drawnAnswer(1170, 2532, movingLate)
    expect([
      fits.shown,
      gifFile.shown,
      animated.shown,
      animatedLate.shown,
    ]).toEqual([pngAddress, gifAddress, moving, movingLate])
  })

  test('keeps the bytes of the picture when the browser cannot draw or encode the copy', async () => {
    screenDensity(3)
    // happy-dom gives a canvas no context to draw on.
    const noCanvas = await drawnAnswer(1170, 2532, pngAddress)
    const canvas = fakeCanvas(false)
    const noEncode = await drawnAnswer(1170, 2532, pngAddress)
    expect({
      shown: [noCanvas.shown, noEncode.shown],
      kept: canvas.kept(),
    }).toEqual({ shown: [pngAddress, pngAddress], kept: 0 })
  })
})
