// @vitest-environment happy-dom

import { describe, expect, onTestFinished, test } from 'vitest'
import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import { filesFor, startFiles } from '../../files/files-test-kit'
import { filePaths } from '../../shared/files'
import type { FileEntry } from '../../shared/generated/FileEntry'
import { agentKey } from '../../shared/transcript/item-keys'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import {
  mountStored,
  openedPicture,
  pictureIn,
  shownIn,
  storedShot,
  type StoredChatState,
} from './stored-picture-test-kit'

// The stored picture of an image of an answer whose file the tree does not
// list: which images show one, and the text that it shows, its title, its
// label, its alternative text, and the name of its window, as "Pictures in
// answers" of `file-mentions-answers.md` says.

/** A secret value, which the exact-copy filter hid in each plain copy. */
const secret = 'private-token'

/** The ID of the item of the answer in the transcript. */
const message = agentKey('turn-1', 'a-1')

/** Mounts an answer of `text` in a chat with stored pictures. */
function mountAnswer(text: string, state: StoredChatState) {
  return mountStored(<AgentText id={message} text={text} />, state)
}

/** The label of each box of a picture whose read waits. */
function boxLabels(root: Element): string[] {
  const labels = root.querySelectorAll(`.${pictureStyles.label}`)
  return Array.from(labels, (label) => label.textContent ?? '')
}

describe('the stored picture of an image that the tree does not list', () => {
  test('an address that writes a secret value with an escape shows no part of it, and "Picture" as its one name, while its read waits, in its window, without its picture, and in a heading', async () => {
    const view = await mountAnswer(
      [
        '# ![](shots/%70rivate-token.png)',
        '',
        'See ![](shots/%70rivate-token.png) and ![ ](shots/&#112;rivate-token.png).',
      ].join('\n'),
      { running: false, files: false },
    )
    view.near.come()
    const waiting = {
      shown: shownIn(view.container),
      labels: boxLabels(view.container),
      shows: view.container.innerHTML.includes(secret),
    }
    await view.stored.answer(0, storedShot)
    await view.stored.answer(1, { status: 'missing' })
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    const heading = view.container.querySelector('h1')
    expect({
      waiting,
      alt: pictureIn(view.container).querySelector('img')?.alt,
      window: openedPicture(view.container)?.name,
      text: view.container.querySelector('p')?.textContent,
      heading: heading?.textContent,
      titles: view.container.querySelectorAll('h1 [title], p [title]').length,
      shows: view.container.innerHTML.includes(secret),
    }).toEqual({
      waiting: {
        shown: [
          { tag: 'span', shows: 'box', title: null },
          { tag: 'span', shows: 'box', title: null },
        ],
        labels: ['Picture', 'Picture'],
        shows: false,
      },
      alt: 'Picture',
      window: 'Picture',
      // The picture keeps the Markdown image as its hidden copy text.
      text: 'See ![](shots/%70rivate-token.png) and Picture.',
      heading: 'Picture',
      titles: 0,
      shows: false,
    })
  })

  test('a plain address shows its path as the title, and its file name as the label and the name of its window', async () => {
    const view = await mountAnswer('See ![](shots/after.png).', {
      running: false,
      files: false,
    })
    view.near.come()
    const waiting = {
      shown: shownIn(view.container),
      labels: boxLabels(view.container),
    }
    await view.stored.answer(0, storedShot)
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    expect({
      waiting,
      alt: pictureIn(view.container).querySelector('img')?.alt,
      window: openedPicture(view.container)?.name,
    }).toEqual({
      waiting: {
        shown: [{ tag: 'span', shows: 'box', title: 'shots/after.png' }],
        labels: ['after.png'],
      },
      alt: 'after.png',
      window: 'after.png',
    })
  })

  test('an image of a file that the tree lists with a label that hides a secret value shows only its alt text, and reads no stored picture', async () => {
    const hidden: FileEntry = {
      path: `shots/${secret}.png`,
      displayPath: 'shots/[secret].png',
      name: '[secret].png',
      kind: 'file',
      change: null,
    }
    const server = new FakeApiServer({ savedLists: false })
    const tree = filePaths.tree(FAKE_IDS.org, FAKE_IDS.workspace)
    server.json('GET', tree, { revision: 1, entries: [hidden] })
    const files = filesFor(server)
    onTestFinished(() => files.stop())
    await startFiles(files)
    const view = await mountStored(
      <AgentText id={message} text="See ![Shot](shots/%70rivate-token.png)." />,
      { running: true, files: true },
      files,
    )
    view.near.come()
    expect({
      asked: view.stored.asked(),
      shown: shownIn(view.container),
      text: view.container.querySelector('p')?.textContent,
    }).toEqual({ asked: [], shown: [], text: 'See Shot.' })
  })

  test('an absolute address keeps its stored picture after a change of the repository folder, and while the chat has no folder', async () => {
    const old = '/home/user/code/checkout'
    const address = `${old}/shots/after.png`
    const view = await mountAnswer(`See ![Phone](${address}).`, {
      running: false,
      files: true,
      root: old,
    })
    view.near.come()
    /** Gives each read the stored picture, and tells what the image shows. */
    const shows = async () => {
      for (const index of view.stored.reads.keys())
        await view.stored.answer(index, storedShot)
      for (const picture of view.decoded) picture.draw(390, 844)
      return shownIn(view.container)
    }
    const before = await shows()
    await view.show({ running: false, files: true, root: '/home/code/shop' })
    const moved = await shows()
    await view.show({ running: false, files: true, root: null })
    const none = await shows()
    const asked = view.stored
      .asked()
      .map((key) =>
        key.kind === 'answer' ? [key.messageId, key.address].join(' ') : '',
      )
    expect({ asked: [...new Set(asked)], before, moved, none }).toEqual({
      asked: [`${message} ${address}`],
      before: [{ tag: 'button', shows: 'picture', title: 'shots/after.png' }],
      moved: [{ tag: 'button', shows: 'picture', title: address }],
      none: [{ tag: 'button', shows: 'picture', title: address }],
    })
  })
})
