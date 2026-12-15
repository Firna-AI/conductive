// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test } from 'vitest'
import { accessibleName } from '../../test-support/dom-queries'
import { agentKey } from '../../shared/transcript/item-keys'
import { press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import { WorkFold } from '../components/WorkFold'
import { shotAddress } from './picture-test-kit'
import {
  mountStored,
  openedPicture,
  pictureIn,
  shownIn,
  storedShot,
  type StoredChatState,
} from './stored-picture-test-kit'

/** The ID of the item of the answer in the transcript. */
const item = agentKey('turn-1', 'answer-1')

const answer = 'The phone view: ![Phone view](shots/after.png). It fits.'

/**
 * The key of the stored picture of an image of the answer: the ID of the
 * item, with its turn, and the address.
 */
const keyOf = (address: string, message = item) =>
  ({ kind: 'answer', messageId: message, address }) as const

/** Mounts an answer of `text` in a chat with stored pictures. */
function mountAnswer(text: string, state: StoredChatState) {
  return mountStored(<AgentText id={item} text={text} />, state)
}

describe('a stored picture of an answer', () => {
  test('shows from the stored picture first, with no live read, and opens the file tab while the cloud computer runs', async () => {
    const view = await mountAnswer(answer, { running: true, files: true })
    view.near.come()
    const asked = view.stored.asked()
    await view.stored.answer(0, storedShot)
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    expect({
      asked,
      live: view.live.asked(),
      shown: shownIn(view.container),
      opened: view.opened,
      dialog: openedPicture(view.container),
    }).toEqual({
      asked: [keyOf('shots/after.png')],
      live: [],
      shown: [{ tag: 'a', shows: 'picture', title: 'shots/after.png' }],
      opened: ['shots/after.png'],
      dialog: null,
    })
  })

  test('reads the live file only when no stored picture exists and the cloud computer runs', async () => {
    const outcomes = []
    for (const running of [true, false]) {
      const view = await mountAnswer(answer, { running, files: true })
      view.near.come()
      await view.stored.answer(0, { status: 'missing' })
      outcomes.push({
        running,
        live: view.live.asked(),
        shown: shownIn(view.container),
      })
      await view.rerender(null)
    }
    expect(outcomes).toEqual([
      {
        running: true,
        live: [{ path: 'shots/after.png', message: item }],
        shown: [{ tag: 'a', shows: 'box', title: 'shots/after.png' }],
      },
      {
        running: false,
        live: [],
        shown: [{ tag: 'a', shows: 'link', title: 'shots/after.png' }],
      },
    ])
  })

  test('shows no picture after a failed stored read, and makes no live read', async () => {
    const view = await mountAnswer(answer, { running: true, files: true })
    view.near.come()
    await view.stored.answer(0, { status: 'failed' })
    expect({
      live: view.live.asked(),
      shown: shownIn(view.container),
    }).toEqual({
      live: [],
      shown: [{ tag: 'a', shows: 'link', title: 'shots/after.png' }],
    })
  })

  test('a press opens the stored picture in its window, with no resume, while the cloud computer does not run', async () => {
    const view = await mountAnswer(answer, { running: false, files: true })
    view.near.come()
    await view.stored.answer(0, storedShot)
    view.decoded[0]?.draw(390, 844)
    const picture = pictureIn(view.container)
    await press(picture)
    const dialog = view.container.querySelector('[role="dialog"]')
    expect({
      tag: picture.tagName,
      opened: view.opened,
      dialog: openedPicture(view.container),
      buttons: Array.from(dialog?.querySelectorAll('button') ?? [], (button) =>
        accessibleName(button),
      ),
    }).toEqual({
      tag: 'BUTTON',
      opened: [],
      dialog: {
        name: 'after.png',
        picture: shotAddress,
        buttons: expect.any(Array),
      },
      buttons: ['Close', 'Zoom out', 'Zoom in', 'Fit'],
    })
  })

  test('on a phone, a press opens the stored picture on its own page, which Chat closes', async () => {
    const view = await mountAnswer(answer, {
      running: false,
      files: true,
      mobile: true,
    })
    view.near.come()
    await view.stored.answer(0, storedShot)
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    const dialog = view.container.querySelector('[role="dialog"]')
    const buttons = Array.from(dialog?.querySelectorAll('button') ?? [])
    const shown = {
      name: dialog?.getAttribute('aria-label'),
      buttons: buttons.map((button) => accessibleName(button)),
    }
    const back = buttons[0]
    if (!back) throw new Error('The page has no way back')
    await press(back)
    expect({ shown, closed: openedPicture(view.container) }).toEqual({
      shown: {
        name: 'after.png',
        buttons: ['Back to Chat', 'Zoom out', 'Zoom in', 'Fit'],
      },
      closed: null,
    })
  })

  test('a chat without a tree asks for the stored picture of each image of a picture file, and shows its label without one', async () => {
    const text = [
      'Before ![Phone before](shots/before.png), after',
      '![Phone after](.context/after.png), and ![the notes](docs/notes.pdf).',
    ].join(' ')
    const view = await mountAnswer(text, { running: false, files: false })
    view.near.come()
    const asked = view.stored.asked()
    await view.stored.answer(0, storedShot)
    await view.stored.answer(1, { status: 'missing' })
    act(() => view.decoded[0]?.draw(390, 844))
    await press(pictureIn(view.container))
    expect({
      asked,
      shown: shownIn(view.container),
      text: view.container.querySelector('p')?.textContent,
      dialog: openedPicture(view.container)?.name,
    }).toEqual({
      asked: [keyOf('shots/before.png'), keyOf('.context/after.png')],
      shown: [{ tag: 'button', shows: 'picture', title: 'shots/before.png' }],
      // The picture keeps the Markdown image as its hidden copy text.
      text: 'Before ![Phone before](shots/before.png), after Phone after, and the notes.',
      dialog: 'before.png',
    })
  })

  test('an image of a file that the tree does not list shows its stored picture, with no live read', async () => {
    const text = 'The ignored shot: ![Ignored](.context/ignored.png).'
    const view = await mountAnswer(text, { running: true, files: true })
    view.near.come()
    await view.stored.answer(0, storedShot)
    view.decoded[0]?.draw(390, 844)
    expect({
      asked: view.stored.asked(),
      live: view.live.asked(),
      shown: shownIn(view.container),
    }).toEqual({
      asked: [keyOf('.context/ignored.png')],
      live: [],
      shown: [{ tag: 'a', shows: 'picture', title: '.context/ignored.png' }],
    })
  })

  test('an open message line in the work of a later turn asks for the stored picture of its own turn', async () => {
    // The runner used the message ID `answer-1` in turn 1 too.
    const line = agentKey('turn-2', 'answer-1')
    const view = await mountStored(
      <WorkFold
        steps={[
          {
            kind: 'item',
            item: {
              kind: 'agent',
              id: line,
              turnId: 'turn-2',
              text: 'Checking ![Phone view](shots/after.png)',
              complete: true,
            },
          },
        ]}
      />,
      { running: false, files: true },
    )
    const summaries = view.container.querySelectorAll('summary')
    for (const summary of summaries) await press(summary)
    view.near.come()
    expect({ lines: summaries.length, asked: view.stored.asked() }).toEqual({
      lines: 2,
      asked: [keyOf('shots/after.png', line)],
    })
  })
})
