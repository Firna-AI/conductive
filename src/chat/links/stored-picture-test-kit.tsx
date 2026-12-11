import { act, type ReactNode } from 'react'
import type {
  StoredPictureRead,
  StoredPictures,
} from '../../files/page/picture-reads'
import type { ChatPictureKey } from '../../shared/chat-pictures'
import { OverlayHost } from '../../shell/ui/Overlay'
import { deferred, type Deferred } from '../../test-support/mount'
import { StoredPicturesProvider } from './stored-pictures'

// The helpers of the DOM tests of stored chat pictures. Tests only.

/** A read of the fake stored reads, with the reply that the test gives. */
interface StoredRead {
  key: ChatPictureKey
  name: string
  reply: Deferred<StoredPictureRead>
}

/** Stored picture reads that wait until the test answers them. */
export function fakeStored() {
  const reads: StoredRead[] = []
  const stored: StoredPictures = {
    readStored(key, name) {
      const reply = deferred<StoredPictureRead>()
      reads.push({ key, name, reply })
      return reply.promise
    },
  }
  return {
    stored,
    reads,
    /** Each read, as its key and its name. */
    asked: () => reads.map(({ key, name }) => ({ key, name })),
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
