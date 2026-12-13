import { act } from 'react'
import { vi } from 'vitest'
import { agentKey } from '../../shared/transcript/item-keys'
import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import { AgentText } from '../components/AgentText'
import { mountStored, pictureIn } from './stored-picture-test-kit'

/**
 * Test kit of the previews of answer pictures, for test files that run in
 * happy-dom, which draws no canvas and lays out no box. Tests only.
 */

/** What the fake canvas drew: the address of the image and the size. */
interface Drawn {
  source: string
  width: number
  height: number
}

/**
 * A canvas that draws, in place of the canvas of a browser. As in a
 * browser, a draw holds only while the canvas keeps the size that it had
 * at the draw, and the encode of a canvas of no size gives no bytes. Its
 * encode gives the format, and bytes that name what the canvas drew, so
 * the address of a copy says which image it shows and at which size. A
 * canvas that drew nothing gives bytes that name nothing. With `encodes`
 * false, each encode fails, as a browser that cannot encode the copy does.
 * `kept` counts each canvas with a context that still has a size, and so
 * holds memory.
 */
export function fakeCanvas(encodes = true) {
  const draws = new WeakMap<HTMLCanvasElement, Drawn>()
  const made: HTMLCanvasElement[] = []
  const drawnNow = (canvas: HTMLCanvasElement) => {
    const drawn = draws.get(canvas)
    const same = drawn?.width === canvas.width && drawn.height === canvas.height
    return same ? drawn : null
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function (this: HTMLCanvasElement) {
      made.push(this)
      const draw = (image: { src: string }, ...place: number[]) => {
        const [, , width = 0, height = 0] = place
        draws.set(this, { source: image.src, width, height })
      }
      const context = { imageSmoothingQuality: 'low', drawImage: draw }
      return context as unknown as CanvasRenderingContext2D
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    done: BlobCallback,
    format?: string,
  ) {
    const empty = this.width === 0 || this.height === 0
    const drawn = JSON.stringify(drawnNow(this))
    done(encodes && !empty ? new Blob([drawn], { type: format }) : null)
  })
  return {
    kept: () =>
      made.filter((canvas) => canvas.width > 0 || canvas.height > 0).length,
  }
}

/**
 * The copy that the address `shown` holds, from `fakeCanvas`: its format
 * and what the canvas drew, or null for an address of no copy.
 */
export function copyOf(shown: string | null | undefined) {
  const match = /^data:([^;]+);base64,(.*)$/.exec(shown ?? '')
  if (!match?.[1] || match[2] === undefined) return null
  try {
    const drawn = JSON.parse(atob(match[2])) as Drawn | null
    return { format: match[1], drawn }
  } catch {
    return null
  }
}

/** Sets the device pixels for each CSS px of the screen. */
export function screenDensity(density: number) {
  vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(density)
}

/**
 * Gives the box of each picture whose read runs a width of `width` CSS px
 * and the height of 240 CSS px of its styles, as a browser lays it out.
 */
export function pictureBoxWidth(width: number) {
  const own = Element.prototype.getBoundingClientRect
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return this.classList.contains(pictureStyles.loading)
        ? DOMRect.fromRect({ width, height: 240 })
        : own.call(this)
    },
  )
}

/**
 * The picture of the answer in `root`, once it shows. Each round lets the
 * decode, the encode, and the read of a copy go on, and then renders. React
 * renders an update in a test only when its `act` ends, so each round is
 * one `act`.
 */
async function shownPicture(root: Element): Promise<HTMLElement> {
  for (let round = 0; round < 20; round += 1) {
    if (root.querySelector(`.${pictureStyles.picture}`)) break
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
  return pictureIn(root)
}

/** The ID of the item of the answer in the transcript. */
const item = agentKey('turn-1', 'answer-1')

const answer = 'The phone view: ![Phone view](shots/after.png). It fits.'

/**
 * An answer with a screenshot whose stored picture the browser draws at
 * `width` × `height`, with `address` as its bytes, once the picture shows.
 * The cloud computer does not run, so a press opens the stored picture.
 */
export async function drawnAnswer(
  width: number,
  height: number,
  address: string,
) {
  const view = await mountStored(<AgentText id={item} text={answer} />, {
    running: false,
    files: true,
  })
  view.near.come()
  await view.stored.answer(0, { status: 'picture', address, drawing: false })
  view.decoded[0]?.draw(width, height)
  const picture = await shownPicture(view.container)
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

/**
 * A PNG file with the `acTL` chunk of an animation before its pixels, as a
 * `data:` address, after a text chunk of `text` bytes. Its chunks hold no
 * real pixels, because only the browser, which the test fakes, decodes
 * them.
 */
export function animatedPngAddress(text = 0): string {
  const chunk = (type: string, length: number) => [
    ...[24, 16, 8, 0].map((shift) => (length >>> shift) & 0xff),
    ...Array.from(type, (char) => char.charCodeAt(0)),
    ...new Array<number>(length + 4).fill(0),
  ]
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  const bytes = [
    ...signature,
    ...chunk('IHDR', 13),
    ...(text > 0 ? chunk('tEXt', text) : []),
    ...chunk('acTL', 8),
    ...chunk('IDAT', 0),
  ]
  const binary = bytes.map((byte) => String.fromCharCode(byte)).join('')
  return `data:image/png;base64,${btoa(binary)}`
}
