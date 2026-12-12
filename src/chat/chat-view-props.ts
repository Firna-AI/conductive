import type { ReactNode } from 'react'
import type { Agent } from '../shared/generated/Agent'
import type { Workspace } from '../shared/generated/Workspace'
import type { WorkspaceView } from '../shared/workspace-view'
import type { ComposerFocus } from './components/composer-requests'
import type { ChatHost } from './components/session-parts'
import type { RenderTab } from './components/tab-row'
import type { ChatStoredPictures } from './links/stored-pictures'
import type { ChatMentions } from './mentions/MentionsContext'
import type { CopyServices } from './transcript-copy'
import type { Clock } from './ui/clock'

/** How the chat shows, and what it tells the app. */
export interface ChatViewProps {
  /** The phone layout takes 40 px touch targets and sheets for menus. */
  viewport: 'desktop' | 'mobile'
  /** The time source for durations and relative times. */
  clock?: Clock
  /**
   * The clipboard, the clock, and the timers of a copy of a transcript, such
   * as the services of the app. Keep it stable: it keeps the text of a copy
   * that the clipboard refused, as `copyTranscript` says. Without it, the
   * chat copies through the clipboard of the browser.
   */
  copy?: CopyServices
  /**
   * Names and draws a file, diff, or Preview tab of the saved view at its
   * place in the tab row, as `RenderTab` says. Without it, the row shows only the session
   * tabs, as on a phone.
   */
  renderTab?: RenderTab
  /**
   * A page that the app shows in place of the chat of the open session, such
   * as an open file. The session tabs and the overlays stay, and no session
   * tab shows as the current one.
   */
  content?: ReactNode
  /**
   * Parts that the app keeps mounted under the chat or the `content`, such
   * as the pages of the Preview tabs, which stay loaded while another tab
   * shows. The app hides each part that does not show.
   */
  kept?: ReactNode
  /** The workspace record, its state, and the title from its first message. */
  onWorkspaceChange?: (workspace: Workspace) => void
  /** The open tabs, as the chat saves them through the view route. */
  onViewChange?: (view: WorkspaceView) => void
  /** A file chip of a finished turn opens its diff. */
  onOpenDiff?: (path: string) => void
  /**
   * A plain click on a workspace chip in a message or an answer opens the
   * page of its link, such as through the navigation of the app. Without
   * it, a chip is a plain link that the browser opens.
   */
  onOpenPage?: (to: string) => void
  /** The notice of an agent with no login leads to its Connect form. */
  onConnectAgent?: (agent: Agent) => void
  /**
   * The files of the workspace that the composer lists after `@`, and what
   * a press on a file chip opens, as `ChatMentions` says. Without it, the
   * composer has no list, and a message shows each mention as text.
   */
  mentions?: ChatMentions
  /**
   * The stored pictures of the chat, which it shows in each state of the
   * cloud computer, also in an archived workspace, and which a press opens
   * while the cloud computer does not run. Without it, the chat reads no
   * stored picture.
   */
  pictures?: ChatStoredPictures
  /** The start steps and the sandbox bar that the app draws, as `ChatHost` says. */
  host?: ChatHost
  /**
   * The app shows the workspace read-only, such as while its org is
   * suspended. The chat then shows its history, changes its tabs in the
   * browser only, and sends no write. An archived workspace is read-only
   * without it.
   */
  readOnly?: boolean
  /**
   * The composer takes the focus when it shows, as after a click on the
   * workspace in the sidebar. `ComposerFocus` gives the rules.
   */
  composerFocus?: ComposerFocus | null
}
