// @vitest-environment happy-dom

import { beforeEach, expect, test } from 'vitest'
import imageStyles from '../../ui/components/files/ImageView.module.css'
import { agentKey } from '../../shared/transcript/item-keys'
import { byRole } from '../../test-support/dom-queries'
import { layOut } from '../../test-support/layout'
import { press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import {
  message,
  mountChip,
  screenshot,
} from '../components/stored-chip-test-kit'
import { shotAddress } from './picture-test-kit'
import {
  mountStored,
  openedPicture,
  pictureIn,
  shownIn,
} from './stored-picture-test-kit'

// The reply of a stored picture is the one source of its format. These
// tests give a reply whose format differs from the extension of the image,
// which only the reply can explain.

beforeEach(() => layOut(`.${imageStyles.stage}`, { width: 432, height: 400 }))

/** Mounts an answer of `text` in an archived chat with stored pictures. */
function mountAnswer(text: string) {
  return mountStored(<AgentText id={agentKey('turn-1', 'a-1')} text={text} />, {
    running: false,
    files: false,
  })
}

/**
 * Zooms the open stored picture, which fits its window at 100%, as a
 * picture of 200 × 100 or of 300 × 150 does, to 200%, and tells whether
 * its pixels show sharp.
 */
async function sharpAt200(): Promise<boolean | undefined> {
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
  if (!dialog) throw new Error('No stored picture is open')
  await press(byRole('button', 'Zoom in', dialog))
  await press(byRole('button', 'Zoom in', dialog))
  const zoom = dialog.querySelector('[aria-label^="Zoom "][role="img"]')
  if (zoom?.textContent !== '200%') throw new Error('The zoom is not 200%')
  return dialog
    .querySelector('img')
    ?.parentElement?.classList.contains(imageStyles.sharp)
}

test('a stored picture whose reply names a drawing with no size shows at the size of a drawing', async () => {
  const view = await mountAnswer('![Flow](docs/flow.png)')
  view.near.come()
  await view.stored.answer(0, {
    status: 'picture',
    address: shotAddress,
    drawing: true,
  })
  view.decoded[0]?.draw(0, 0)
  expect({
    shown: shownIn(view.container),
    width: pictureIn(view.container).style.getPropertyValue('--picture-width'),
  }).toEqual({
    shown: [{ tag: 'button', shows: 'picture', title: 'docs/flow.png' }],
    width: '300px',
  })
})

test('the window of a stored picture shows sharp pixels at 200% unless its reply names a drawing', async () => {
  const sharp: Record<string, boolean | undefined> = {}
  for (const [address, drawing] of [
    ['docs/flow.svg', false],
    ['shots/after.png', true],
  ] as const) {
    const view = await mountAnswer(`![Shot](${address})`)
    view.near.come()
    await view.stored.answer(0, {
      status: 'picture',
      address: shotAddress,
      drawing,
    })
    view.decoded[0]?.draw(200, 100)
    await press(pictureIn(view.container))
    sharp[address] = await sharpAt200()
    await view.rerender(null)
  }
  expect(sharp).toEqual({ 'docs/flow.svg': true, 'shots/after.png': false })
})

test('the chip of an attached PNG file opens a stored drawing with no size at the size of a drawing, with smooth pixels', async () => {
  const view = await mountChip(message(await screenshot()), {
    running: false,
    files: true,
  })
  await press(view.chip())
  await view.stored.answer(0, {
    status: 'picture',
    address: shotAddress,
    drawing: true,
  })
  view.decoded[0]?.draw(0, 0)
  expect({
    opened: view.opened,
    dialog: openedPicture(view.container)?.name,
    sharp: await sharpAt200(),
  }).toEqual({ opened: [], dialog: 'Login screen.png', sharp: false })
})
