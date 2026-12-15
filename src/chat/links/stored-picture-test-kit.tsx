import { act, type ReactNode } from 'react'
import pictureStyles from '../../ui/components/chat/AnswerPicture.module.css'
import inline from '../../ui/components/common/InlineText.module.css'
import type { WorkspaceFiles } from '../../files/model/files-store'
import { fakeDecoder } from '../../files/page/picture-test-kit'
import type {
  StoredPictureRead,
  StoredPictures,
} from '../../files/page/picture-reads'
import type { ChatPictureKey } from '../../shared/chat-pictures'
import { OverlayHost } from '../../shell/ui/Overlay'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { deferred, mount, type Deferred } from '../../test-support/mount'
import { ChatPane } from '../components/ChatPane'
import { MentionsProvider } from '../mentions/MentionsContext'
import { LinksProvider } from './LinksContext'
import {
  fakeNearView,
  fakeReader,
  pictureMentions,
  shotAddress,
} from './picture-test-kit'
import { StoredPicturesProvider } from './stored-pictures'

// The helpers of the DOM tests of stored chat pictures. Tests only.

/** A read of the fake stored reads, with the reply that the test gives. */
interface StoredRead {
  key: ChatPictureKey
  reply: Deferred<StoredPictureRead>
}

/** The reply of the stored picture of a screenshot, which is no drawing. */
export const storedShot: StoredPictureRead = {
  status: 'picture',
  address: shotAddress,
  drawing: false,
}

/** Stored picture reads that wait until the test answers them. */
export function fakeStored() {
  const reads: StoredRead[] = []
  const stored: StoredPictures = {
    readStored(key) {
      const reply = deferred<StoredPictureRead>()
      reads.push({ key, reply })
      return reply.promise
    },
  }
  return {
    stored,
    reads,
    /** The key of each read. */
    asked: () => reads.map(({ key }) => key),
    /** Ends a read with `read`, and lets the chat show the outcome. */
    async answer(index: number, read: StoredPictureRead) {
      await act(async () => {
        reads[index]?.reply.resolve(read)
      })
    },
  }
}

/**
 * The stored pictures of a chat around `children`, in the overlay layer of
 * a frame, where the window or the page of a stored picture opens.
 */
export function StoredChat(props: {
  stored: StoredPictures
  running: boolean
  mobile?: boolean
  children: ReactNode
}) {
  return (
    <OverlayHost>
      <StoredPicturesProvider
        mobile={props.mobile ?? false}
        value={{ reads: props.stored, running: props.running }}
      >
        {props.children}
      </StoredPicturesProvider>
    </OverlayHost>
  )
}

/** The state of a chat with stored pictures. */
export interface StoredChatState {
  /** The cloud computer runs. The mount then also gives live reads. */
  running: boolean
  /** The chat has the tree of a workspace that is not archived. */
  files: boolean
  mobile?: boolean
  /** The repository folder of the chat, or null without one. */
  root?: string | null
}

/**
 * Mounts `content`, such as an answer, in the chat pane of a chat with
 * stored pictures, in `state`, with the tree of `pictureMentions`, or with
 * the started `files`. A press on a file notes its path in `opened`.
 * `show` draws the same content in another state, with the reads of the
 * mount, such as after a change of the repository folder.
 */
export async function mountStored(
  content: ReactNode,
  state: StoredChatState,
  files?: WorkspaceFiles,
) {
  const near = fakeNearView()
  const decoded = fakeDecoder()
  const live = fakeReader()
  const stored = fakeStored()
  const reader = state.running ? live.reader : undefined
  const { mentions, opened } = await pictureMentions(reader, files)
  const draw = (shown: StoredChatState) => (
    <LinksProvider value={{ links: { orgId: FAKE_IDS.org, workspaces: [] } }}>
      <MentionsProvider
        root={shown.root ?? null}
        value={shown.files ? mentions : null}
      >
        <StoredChat
          mobile={shown.mobile}
          running={shown.running}
          stored={stored.stored}
        >
          <ChatPane footer={null} mobile={false} sent={[]}>
            {content}
          </ChatPane>
        </StoredChat>
      </MentionsProvider>
    </LinksProvider>
  )
  const view = await mount(draw(state))
  const show = (shown: StoredChatState) => view.rerender(draw(shown))
  return { ...view, near, decoded, live, stored, opened, show }
}

/**
 * What each image of the first paragraph shows: the element of a picture,
 * of its box, or of its link, with its state and its title. A label as
 * plain text has none.
 */
export function shownIn(root: Element) {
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

/**
 * What each image of `block`, such as a paragraph or a heading, shows as a
 * picture, a box, or a link: its state, its name, and its title. The name
 * is the alternative text of a picture, the label of a box, or the text of
 * a link. A label as plain text is no such part.
 */
export function namedIn(block: Element | null | undefined) {
  const parts = block?.querySelectorAll(
    `.${pictureStyles.picture}, .${pictureStyles.loading}, .${inline.link}`,
  )
  return Array.from(parts ?? [], (part) => {
    const title = part.getAttribute('title')
    if (part.classList.contains(pictureStyles.picture)) {
      const name = part.querySelector('img')?.alt
      return { shows: 'picture', name, title }
    }
    if (part.classList.contains(pictureStyles.loading)) {
      const name = part.querySelector(`.${pictureStyles.label}`)?.textContent
      return { shows: 'box', name, title }
    }
    return { shows: 'link', name: part.textContent, title }
  })
}

/** The first picture that a press can reach. */
export function pictureIn(root: Element): HTMLElement {
  const picture = root.querySelector<HTMLElement>(`.${pictureStyles.picture}`)
  if (!picture) throw new Error('No picture shows')
  return picture
}

/** The dialog of an open stored picture: its name and its buttons. */
export function openedPicture(root: ParentNode) {
  const dialog = root.querySelector('[role="dialog"]')
  if (!dialog) return null
  return {
    name: dialog.getAttribute('aria-label'),
    picture: dialog.querySelector('img')?.getAttribute('src'),
    buttons: Array.from(dialog.querySelectorAll('button'), (button) =>
      button.getAttribute('aria-label'),
    ),
  }
}
