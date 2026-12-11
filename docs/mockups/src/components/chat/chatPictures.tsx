import { createContext, useContext, type ReactNode } from 'react'

/**
 * How the chat shows the pictures of the answers. While the cloud computer
 * runs: `shown`, when each read is done, so each picture shows, or
 * `loading`, while the reads still run, so each shows the box of its
 * label. A press then opens the file tab. While the cloud computer does
 * not run: `stored`, so each picture with a stored picture shows from that
 * copy, and a press opens the stored picture with no resume (stored picture
 * decision 1 C and design call 10).
 */
export const pictureReads = ['shown', 'loading', 'stored'] as const

export type PictureRead = (typeof pictureReads)[number]

const ChatPicturesContext = createContext<PictureRead | undefined>(undefined)

/**
 * Gives each answer inside it the reads of its pictures. Without a read,
 * as for the messages from before the stored pictures while the cloud
 * computer does not run, each picture shows as its link.
 */
export function ChatPictures(props: {
  read: PictureRead | undefined
  children: ReactNode
}) {
  return (
    <ChatPicturesContext.Provider value={props.read}>
      {props.children}
    </ChatPicturesContext.Provider>
  )
}

/** The reads of the pictures of the chat, or none while it reads none. */
export function useChatPictures(): PictureRead | undefined {
  return useContext(ChatPicturesContext)
}
