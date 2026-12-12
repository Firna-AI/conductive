// @vitest-environment happy-dom

import { describe, expect, test } from 'vitest'
import { agentKey } from '../../shared/transcript/item-keys'
import { press } from '../../test-support/mount'
import { AgentText } from '../components/AgentText'
import {
  mountStored,
  namedIn,
  openedPicture,
  pictureIn,
  storedShot,
  type StoredChatState,
} from './stored-picture-test-kit'

// The one name and the one title of the image of a picture file in each
// form: its picture, its box, its link, and its label as text, in a
// paragraph and in a heading, as "Pictures in answers" of
// `file-mentions-answers.md` says.

/** The ID of the item of the answer in the transcript. */
const message = agentKey('turn-1', 'a-1')

/** Mounts an answer of `text` in a chat with stored pictures. */
function mountAnswer(text: string, state: StoredChatState) {
  return mountStored(<AgentText id={message} text={text} />, state)
}

describe('the name and the title of the picture of an image', () => {
  test('an image of a file of the tree with an escaped address and no alt text, or alt text of spaces, shows the name and the path of its entry in its box, its picture, its window, its link after a failed read, and a heading', async () => {
    const view = await mountAnswer(
      [
        '# ![](shots/%61fter.png)',
        '',
        'See ![](shots/%61fter.png) and ![ ](shots/%62efore.png).',
      ].join('\n'),
      { running: false, files: true },
    )
    view.near.come()
    const paragraph = () => view.container.querySelector('p')
    const waiting = namedIn(paragraph())
    await view.stored.answer(0, storedShot)
    await view.stored.answer(1, { status: 'missing' })
    view.decoded[0]?.draw(390, 844)
    await press(pictureIn(view.container))
    expect({
      waiting,
      shown: namedIn(paragraph()),
      window: openedPicture(view.container)?.name,
      heading: namedIn(view.container.querySelector('h1')),
    }).toEqual({
      waiting: [
        { shows: 'box', name: 'after.png', title: 'shots/after.png' },
        { shows: 'box', name: 'before.png', title: 'shots/before.png' },
      ],
      shown: [
        { shows: 'picture', name: 'after.png', title: 'shots/after.png' },
        { shows: 'link', name: 'before.png', title: 'shots/before.png' },
      ],
      window: 'after.png',
      heading: [{ shows: 'link', name: 'after.png', title: 'shots/after.png' }],
    })
  })

  test('with a tree, an image of a file that the tree does not list shows its label as text in a heading, with no link and no title', async () => {
    const view = await mountAnswer(
      '# The ![ignored shot](.context/ignored.png)',
      { running: true, files: true },
    )
    const heading = view.container.querySelector('h1')
    expect({
      text: heading?.textContent,
      parts: namedIn(heading),
      links: heading?.querySelectorAll('a, [title]').length,
      asked: view.stored.asked(),
    }).toEqual({
      text: 'The ignored shot',
      parts: [],
      links: 0,
      asked: [],
    })
  })
})
