// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test } from 'vitest'
import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import inline from '../../ui/components/common/InlineText.module.css'
import { fakeDecoder } from '../../files/page/picture-test-kit'
import { accessibleName } from '../../test-support/dom-queries'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { mount, press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import { ChatPane } from '../components/ChatPane'
import { MentionsProvider } from '../mentions/MentionsContext'
import { LinksProvider } from './LinksContext'
import {
  fakeNearView,
  fakeReader,
  pictureMentions,
  shotAddress,
} from './picture-test-kit'
import {
  fakeStored,
  openedPicture,
  StoredChat,
} from './stored-picture-test-kit'

/** The ID of the item of the answer in the transcript, and of its message. */
const item = 'agent:turn-1:answer-1'
const messageId = 'answer-1'

const answer = 'The phone view: ![Phone view](shots/after.png). It fits.'

/** The key of the stored picture of an image of the answer. */
const keyOf = (address: string) =>
  ({ kind: 'answer', messageId, address }) as const

/**
 * Mounts an answer in a chat with stored pictures. `running` says whether
 * the cloud computer runs, which also gives the live reads. `files` gives
 * the chat the tree of a workspace that is not archived.
 */
async function mountAnswer(
  text: string,
  options: { running: boolean; files: boolean; mobile?: boolean },
) {
  const near = fakeNearView()
  const decoded = fakeDecoder()
  const live = fakeReader()
  const stored = fakeStored()
  const reader = options.running ? live.reader : undefined
  const { mentions, opened } = await pictureMentions(reader)
  const view = await mount(
    <LinksProvider value={{ links: { orgId: FAKE_IDS.org, workspaces: [] } }}>
      <MentionsProvider value={options.files ? mentions : null}>
        <StoredChat
          mobile={options.mobile}
          running={options.running}
          stored={stored.stored}
        >
          <ChatPane footer={null} mobile={false} sent={[]}>
            <AgentText id={item} messageId={messageId} text={text} />
          </ChatPane>
        </StoredChat>
      </MentionsProvider>
    </LinksProvider>,
  )
  return { ...view, near, decoded, live, stored, opened }
}

/**
 * What each image of the answer shows: the element of a picture, of its
 * box, or of its link, with its state. A label as plain text has none.
 */
function shownIn(root: Element) {
  const paragraph = root.querySelector('p')
  const parts = paragraph?.querySelectorAll(
    `.${pictureStyles.picture}, .${pictureStyles.loading}, .${inline.link}, a`,
  )
  return Array.from(parts ?? [], (part) => ({
    tag: part.tagName.toLowerCase(),
    shows: part.classList.contains(pictureStyles.picture)
      ? 'picture'
      : part.classList.contains(pictureStyles.loading)
        ? 'box'
        : 'link',
    title: part.getAttribute('title'),
  }))
}

/** The first picture of the answer that a press can reach. */
function pictureIn(root: Element): HTMLElement {
  const picture = root.querySelector<HTMLElement>(`.${pictureStyles.picture}`)
  if (!picture) throw new Error('No picture shows')
  return picture
}

describe('a stored picture of an answer', () => {
  test('shows from the stored picture first, with no live read, and opens the file tab while the cloud computer runs', async () => {
    const view = await mountAnswer(answer, { running: true, files: true })
    view.near.come()
    const asked = view.stored.asked()
    await view.stored.answer(0, { status: 'picture', address: shotAddress })
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    expect({
      asked,
      live: view.live.asked(),
      shown: shownIn(view.container),
      opened: view.opened,
      dialog: openedPicture(view.container),
    }).toEqual({
      asked: [{ key: keyOf('shots/after.png'), name: 'shots/after.png' }],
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
    await view.stored.answer(0, { status: 'picture', address: shotAddress })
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
    await view.stored.answer(0, { status: 'picture', address: shotAddress })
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
    await view.stored.answer(0, { status: 'picture', address: shotAddress })
    await view.stored.answer(1, { status: 'missing' })
    act(() => view.decoded[0]?.draw(390, 844))
    await press(pictureIn(view.container))
    expect({
      asked,
      shown: shownIn(view.container),
      text: view.container.querySelector('p')?.textContent,
      dialog: openedPicture(view.container)?.name,
    }).toEqual({
      asked: [
        { key: keyOf('shots/before.png'), name: 'shots/before.png' },
        { key: keyOf('.context/after.png'), name: '.context/after.png' },
      ],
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
    await view.stored.answer(0, { status: 'picture', address: shotAddress })
    view.decoded[0]?.draw(390, 844)
    expect({
      asked: view.stored.asked(),
      live: view.live.asked(),
      shown: shownIn(view.container),
    }).toEqual({
      asked: [
        { key: keyOf('.context/ignored.png'), name: '.context/ignored.png' },
      ],
      live: [],
      shown: [{ tag: 'a', shows: 'picture', title: '.context/ignored.png' }],
    })
  })
})
