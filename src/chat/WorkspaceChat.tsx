import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { TouchScreen } from '../ui/components/common/touch'
import { useFollowTabs } from '../app/tab-places'
import {
  ChatDropAreaProvider,
  useChatDropArea,
} from './components/chat-drop-area'
import { ChatOverlays, chatHistory } from './components/ChatOverlays'
import { SessionChat } from './components/SessionChat'
import { CodeCopyProvider, useCodeCopyAction } from './components/code-copy'
import { useSessionLinkCopy } from './components/session-link-copy'
import { SessionTabs } from './components/SessionTabs'
import { useTabKeys } from './components/tab-keys'
import { rowOf, shownTab } from './components/tab-row'
import { ChatToasts, useTranscriptCopy } from './components/TranscriptCopy'
import type { ChatViewProps } from './chat-view-props'
import { useChatLinksOf } from './links/chat-links'
import { LinksProvider } from './links/LinksContext'
import { StoredPicturesProvider } from './links/stored-pictures'
import { useMentionCopy } from './links/mention-copy'
import { MentionsProvider } from './mentions/MentionsContext'
import { tabSessions } from './state/archive-view'
import {
  isRunning,
  type ChatSnapshot,
  type Overlay,
} from './state/chat-snapshot'
import type { ChatController } from './state/controller'
import { withoutTabs } from './state/tab-order'
import { browserCopy } from './transcript-copy'
import { ChatClock, systemClock, useNow } from './ui/clock'
import { useChatController, type ChatConnection } from './useChatController'
import styles from './WorkspaceChat.module.css'

export interface WorkspaceChatProps extends ChatConnection, ChatViewProps {}

function useReport<T>(value: T | null, report?: (value: T) => void): void {
  useEffect(() => {
    if (value !== null) report?.(value)
  }, [value, report])
}

/**
 * The overlay that the chat shows. A read-only chat sends no write, so it
 * shows only the session history. An open rename or close question then
 * counts as none, also one that opened before the chat turned read-only.
 * The store keeps the edit.
 */
function permittedOverlay(overlay: Overlay, readOnly: boolean): Overlay {
  return readOnly && overlay.kind !== 'history' ? { kind: 'none' } : overlay
}

/**
 * The session tabs, the chat of the open session, and the overlays. The
 * whole column is the drop area of the message box, so a drop of files
 * anywhere on the chat attaches them, as `useChatDropArea` says. Its parts
 * read the time from its clock, through `ChatClock`.
 */
function ChatBody(
  props: ChatViewProps & { controller: ChatController; snapshot: ChatSnapshot },
) {
  const { controller, snapshot } = props
  const readOnly =
    snapshot.workspace?.state === 'archived' || (props.readOnly ?? false)
  const overlay = permittedOverlay(snapshot.overlay, readOnly)
  const mobile = props.viewport === 'mobile'
  const content = props.content ?? null
  const active = snapshot.activeSessionId
  const clock = props.clock ?? systemClock
  // Only the session history ticks here, for the time since each session
  // closed. Each live time in the chat, such as that of a running turn,
  // keeps its own tick from `ChatClock` while it shows.
  const now = useNow(clock, overlay.kind === 'history')
  const links = useChatLinksOf(controller, snapshot, props.onOpenPage)
  const copyServices = props.copy ?? browserCopy
  const copy = useTranscriptCopy(controller, copyServices)
  const copyLink = useSessionLinkCopy(
    controller.target,
    links.origin,
    copyServices,
  )
  const copyCode = useCodeCopyAction(copyServices)
  useMentionCopy()
  useReport(snapshot.workspace, props.onWorkspaceChange)
  useReport(snapshot.view, props.onViewChange)
  useFollowTabs(
    controller.places,
    snapshot.load.state === 'ready'
      ? tabSessions(snapshot).map((session) => session.id)
      : null,
  )
  const reopen = useCallback(
    (sessionId: string) => void controller.reopen(sessionId),
    [controller],
  )
  const history = chatHistory(snapshot, readOnly, now, reopen)
  const tabs = rowOf(
    snapshot.view,
    tabSessions(snapshot),
    shownTab(snapshot.view, active, content !== null),
    (sessionId) => isRunning(snapshot, sessionId),
    props.renderTab,
  )
  useTabKeys({ tabs, controller, history, copy })
  const drops = useChatDropArea()
  const body = (
    <ChatDropAreaProvider value={drops.slot}>
      <SessionTabs
        historyEntries={history}
        historyOpen={overlay.kind === 'history'}
        mobile={mobile}
        onCancelRename={controller.dismissOverlay}
        onClose={controller.requestClose}
        onCloseTabs={(closed) =>
          controller.updateView((view) => withoutTabs(view, closed))
        }
        onCopy={copy}
        onCopyLink={copyLink}
        onMove={controller.moveTab}
        onNew={() => void controller.newSession()}
        onRename={(id, title) => void controller.rename(id, title)}
        onSelect={controller.select}
        onShowHistory={controller.showHistory}
        onStartRename={controller.startRename}
        readOnly={readOnly}
        renaming={overlay.kind === 'rename' ? overlay.sessionId : null}
        tabs={tabs}
      />
      {content ?? (
        <CodeCopyProvider value={copyCode}>
          <SessionChat
            composerFocus={props.composerFocus}
            controller={controller}
            host={props.host}
            mobile={mobile}
            onConnectAgent={props.onConnectAgent}
            onOpenDiff={props.onOpenDiff}
            readOnly={readOnly}
            snapshot={snapshot}
          />
        </CodeCopyProvider>
      )}
      {props.kept}
      <ChatOverlays
        history={history}
        mobile={mobile}
        onConfirmClose={controller.confirmClose}
        onDismiss={controller.dismissOverlay}
        overlay={overlay}
        sessions={snapshot.sessions}
      />
    </ChatDropAreaProvider>
  )
  const column = mobile ? (
    <TouchScreen>
      <div className={styles.phone} {...drops.handlers}>
        {body}
      </div>
    </TouchScreen>
  ) : (
    <div className={styles.column} {...drops.handlers}>
      {body}
    </div>
  )
  return (
    <ChatClock.Provider value={clock}>
      <LinksProvider value={links}>
        <MentionsProvider
          root={snapshot.repositoryFolder}
          value={props.mentions ?? null}
        >
          <StoredPicturesProvider
            mobile={mobile}
            value={props.pictures ?? null}
          >
            {column}
          </StoredPicturesProvider>
        </MentionsProvider>
      </LinksProvider>
    </ChatClock.Provider>
  )
}

/**
 * The chat of one workspace: the session tabs with the session history, and
 * the chat of the open session with its composer. It loads through `client`
 * and follows the workspace through `subscribe`. Give it a stable `client`
 * and `subscribe`, as `useChatController` says.
 */
export function WorkspaceChat(props: WorkspaceChatProps) {
  const { controller, snapshot } = useChatController(
    props,
    props.readOnly ?? false,
  )
  return (
    <ChatToasts>
      <ChatBody {...props} controller={controller} snapshot={snapshot} />
    </ChatToasts>
  )
}

/**
 * The chat of a controller that the app keeps, such as across the pages of
 * a tab. The app shows and hides the controller itself, as
 * `ChatController.show` says. This view only draws it.
 */
export function WorkspaceChatView(
  props: ChatViewProps & { controller: ChatController },
) {
  const { controller } = props
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  )
  return (
    <ChatToasts>
      <ChatBody {...props} snapshot={snapshot} />
    </ChatToasts>
  )
}
