import { act, useState } from 'react'
import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import { TabPlaces } from '../../app/tab-places'
import type { ChatPictures } from '../../files/page/picture-reads'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { mount } from '../../test-support/mount'
import { LinksProvider } from '../links/LinksContext'
import { pictureMentions } from '../links/picture-test-kit'
import { MentionsProvider } from '../mentions/MentionsContext'
import { AgentText } from './AgentText'
import type { BlockHeight, InnerBox } from './block-layout-test-kit'
import { placeMemory, type ChatPlace } from './chat-place'
import { ChatPane } from './ChatPane'
import { stubResizes } from './reading-place-test-kit'

// An answer with pictures in the chat pane, with the layout of its
// paragraphs, for the tests of the reader's place around pictures.

/** The height of the box of a picture while its read runs, in CSS px. */
const boxHeight = 240

/** The height of each picture that came, in CSS px. */
const pictureHeight = 84

/**
 * The height of each paragraph of the answer, as the blocks of
 * `layOutChat`: a paragraph with a picture is as high as the box or the
 * picture that it shows, and each other paragraph is 40 px high.
 */
export const answerBlocks: BlockHeight = (element) => {
  if (element.tagName !== 'P') return undefined
  const picture = element.querySelector('a')
  if (picture?.classList.contains(pictureStyles.loading)) return boxHeight
  if (picture?.classList.contains(pictureStyles.picture)) return pictureHeight
  return 40
}

/**
 * The icon of the box of a picture stands in the middle of the box, as its
 * CSS centres it. Each other part of a paragraph takes its box.
 */
export const iconBox: InnerBox = (element, block) =>
  element.tagName.toLowerCase() === 'svg'
    ? DOMRect.fromRect({ y: block.top + (boxHeight - 16) / 2, height: 16 })
    : undefined

/** The path of the picture of `name` in the tree of `pictureMentions`. */
export const shotPath = (name: 'after' | 'before') => `shots/${name}.png`

/** The link of the picture of `name`, which a new mount draws anew. */
export function shotLink(name: 'after' | 'before'): Element {
  const link = document.querySelector(`a[title="${shotPath(name)}"]`)
  if (!link) throw new Error(`No picture of ${name} shows`)
  return link
}

/**
 * The messages under the answer, so that the chat can scroll under it. Each
 * is a paragraph, so its text lies on the lines of its block.
 */
export const newer = [
  'A newer message.',
  'Another message.',
  'The newest message.',
]

/**
 * Mounts the chat pane with an older message, an answer of `text` with its
 * pictures, and the three `newer` messages, with `reader` as the picture
 * reader. The kept place of the session lives in a `TabPlaces` store, as
 * for a session tab. Each row has its key. `showTab(false)` shows a file
 * tab in place of the chat, and `showTab(true)` draws the chat anew, as a
 * switch of tabs does.
 */
export async function mountAnswer(text: string, reader: ChatPictures) {
  const resize = stubResizes()
  const { mentions } = await pictureMentions(reader)
  const place = placeMemory(new TabPlaces<ChatPlace>(), 'session-1')
  let show: (shown: boolean) => void = () => {}
  function Host() {
    const [shown, setShown] = useState(true)
    show = setShown
    const chat = (
      <ChatPane footer={null} mobile={false} place={place} sent={[]}>
        <div data-row="item:older">An older message.</div>
        <div data-row="item:answer">
          <AgentText id="agent:turn-1:answer-1" text={text} />
        </div>
        {newer.map((message, index) => (
          <div data-row={`item:newer-${index}`} key={message}>
            <p>{message}</p>
          </div>
        ))}
      </ChatPane>
    )
    return (
      <LinksProvider value={{ links: { orgId: FAKE_IDS.org, workspaces: [] } }}>
        <MentionsProvider value={mentions}>
          {shown ? chat : <p>A file tab</p>}
        </MentionsProvider>
      </LinksProvider>
    )
  }
  await mount(<Host />)
  return { resize, showTab: (shown: boolean) => act(async () => show(shown)) }
}
