import { createContext, useContext, type ReactNode } from 'react'

const ChatTreeContext = createContext(true)

/**
 * Says whether the chat inside it reads its answers with the file tree of
 * its workspace. An archived workspace has no file lists, so its chat has
 * no tree: each path stays code and each mention stays text. The chat
 * still asks for the stored picture of each Markdown image by its address, so
 * a stored picture shows there too (stored picture design call 11).
 */
export function ChatTree(props: { tree: boolean; children: ReactNode }) {
  return (
    <ChatTreeContext.Provider value={props.tree}>
      {props.children}
    </ChatTreeContext.Provider>
  )
}

/** Whether the chat has the file tree of its workspace. */
export function useChatTree(): boolean {
  return useContext(ChatTreeContext)
}
