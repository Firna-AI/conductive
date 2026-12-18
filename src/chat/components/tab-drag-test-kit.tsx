import { act, type ReactElement } from 'react'
import { createApiClient } from '../../app/api/client'
import type { FilesNavigation } from '../../files/navigation'
import {
  FileTabItem,
  fileTabName,
  LiftedFileTab,
} from '../../files/tabs/FileTabItem'
import {
  workspaceViewPath,
  type TemporaryTab,
  type WorkspaceTab,
} from '../../shared/workspace-view'
import { byLabel, queryByText } from '../../test-support/dom-queries'
import type { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { holdAnimationFrames, mount, waitFor } from '../../test-support/mount'
import { nameLabel } from '../../shared/name-label'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import { readView } from '../api/read-view'
import type { SubscribeToWorkspace } from '../stream/workspace-stream'
import type { CopyServices } from '../transcript-copy'
import { WorkspaceChat } from '../WorkspaceChat'
import type { RenderTab } from './tab-row'

// The helpers of the tests that mount the chat and drag the tabs of its row.

const viewPath = workspaceViewPath(FAKE_IDS.org, FAKE_IDS.workspace)

/** The session tab of "Address autocomplete", which the chat shows. */
export const first: WorkspaceTab = {
  kind: 'session',
  sessionId: FAKE_IDS.session,
}
/** The session tab of the second session of the fixtures. */
export const second: WorkspaceTab = { kind: 'session', sessionId: 'debounce' }

/** The name that the tab of the second session shows. */
export const debounce = nameLabel(
  workspaceFixtures('ready').sessions.sessions[1].title,
)

/** A fake secret value, which the real path of the file tab holds. */
const secret = 'acme-7f3k'

/**
 * The file tab of "app-[redacted].ts". Its real path holds a fake secret
 * value, which the label of the path hides.
 */
export const file: WorkspaceTab = {
  kind: 'file',
  path: `src/app-${secret}.ts`,
  mode: 'source',
}

/** The mark of the saved view that makes the file tab the temporary tab. */
export const temporaryFile: TemporaryTab = {
  kind: 'file',
  path: `src/app-${secret}.ts`,
}

/** The label of a real path, as the Worker sends it: each secret hidden. */
function labelOf(path: string): string {
  return path.replaceAll(secret, '[redacted]')
}

/**
 * Mounts the chat of the fake workspace, whose saved view holds `tabs`, and
 * marks `temporaryTab` as its temporary tab, else none. A test of a copy
 * gives the services of its clipboard as `copy`.
 */
export async function mountChat(options: {
  server: FakeApiServer
  tabs: readonly WorkspaceTab[]
  temporaryTab?: TemporaryTab
  viewport: 'desktop' | 'mobile'
  renderTab?: RenderTab
  copy?: CopyServices
  readOnly?: boolean
  /** Puts the chat inside providers of the test, such as its dictation. */
  wrap?: (chat: ReactElement) => ReactElement
}) {
  holdAnimationFrames()
  const { server } = options
  const view = {
    tabs: options.tabs,
    activeTab: first,
    temporaryTab: options.temporaryTab ?? null,
  }
  server.json('GET', viewPath, {
    view: { ...view, fileList: 'changes', tool: 'terminal' },
  })
  const subscribe: SubscribeToWorkspace = (_target, after, listener) =>
    server.events.subscribe(after, (message) => listener.message(message))
  const client = createApiClient(server.fetch)
  const wrap = options.wrap ?? ((chat: ReactElement) => chat)
  const render = (readOnly = options.readOnly) =>
    wrap(
      <WorkspaceChat
        client={client}
        copy={options.copy}
        orgId={FAKE_IDS.org}
        readOnly={readOnly}
        renderTab={options.renderTab}
        subscribe={subscribe}
        viewport={options.viewport}
        workspaceId={FAKE_IDS.workspace}
      />,
    )
  const mounted = await mount(render())
  await waitFor(() => queryByText(debounce), 'the session tabs')
  return {
    setReadOnly: (readOnly: boolean) => mounted.rerender(render(readOnly)),
  }
}

/**
 * Names and draws the file and diff tabs with the real tab of the Files
 * screens, as the app does. Each tab takes the label that the Worker sends
 * for its path: the path with the fake secret value hidden. So a name that
 * the row takes from a real path shows the secret value. The tab that
 * `temporary` names is the temporary tab: it draws in italics, and Keep open
 * of its tab menu calls `keep` of the navigation, which changes no view.
 * A label that hides a secret value has no Copy path. A safe path gets
 * the optional copy action, as the app gives it.
 */
export function fileTabs(
  navigation: FilesNavigation,
  temporary: TemporaryTab | null = null,
  copyPath?: (path: string) => void,
): RenderTab {
  return (host) => {
    // These rows hold no Preview or skill tab, so each host tab is a file
    // or a diff.
    if (host.kind === 'preview' || host.kind === 'skill') {
      throw new Error('Only file and diff tabs here')
    }
    const tab = host
    const label = labelOf(tab.path)
    const isTemporary =
      temporary !== null &&
      temporary.kind === tab.kind &&
      'path' in temporary &&
      temporary.path === tab.path
    return {
      title: fileTabName(tab, label),
      draw: (draw) =>
        draw.kind === 'lifted' ? (
          <LiftedFileTab label={label} tab={tab} temporary={isTemporary} />
        ) : (
          <FileTabItem
            close={draw.close}
            item={draw.item}
            label={label}
            link={draw.link}
            navigation={navigation}
            onClose={() => {}}
            selected={false}
            tab={tab}
            temporary={isTemporary}
          />
        ),
      show: () => navigation.navigate(tab),
      keep: isTemporary ? () => navigation.keep(tab) : null,
      copyPath:
        copyPath && label === tab.path ? () => copyPath(tab.path) : null,
    }
  }
}

/** Gives the list item of each tab a box 100 px wide, in this order. */
export function layOut(...tabs: HTMLElement[]) {
  tabs.forEach((tab, index) => {
    const item = tab.closest('li')
    if (!item) throw new Error(`The tab ${tab.textContent} has no list item.`)
    const box = new DOMRect(index * 100, 0, 100, 30)
    Object.defineProperty(item, 'getBoundingClientRect', {
      configurable: true,
      value: () => box,
    })
  })
}

/** Sends a pointer event with the primary button down, unless `init` says otherwise. */
export function pointer(
  target: EventTarget,
  type: string,
  init: PointerEventInit,
) {
  act(() => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        button: 0,
        buttons: 1,
        clientY: 15,
        ...init,
      }),
    )
  })
}

/** What the status of the tab row tells a screen reader. */
export function rowStatus(): string {
  const row = byLabel('Sessions and files')
  return row.querySelector('[role="status"]')?.textContent ?? ''
}

/** The titles of the tabs of the row, in their order on the page. */
export function rowTitles(): string[] {
  const row = byLabel('Sessions and files')
  return Array.from(row.querySelectorAll('li'), (item) => item.textContent)
}

/** The title of the tab that shows as the current one. */
export function shownTab(): string | null {
  return document.querySelector('[aria-current="page"]')?.textContent ?? null
}

/** Whether a lifted copy of the tab shows above the page, outside the row. */
export function liftedCopy(title: string): boolean {
  return Array.from(document.querySelectorAll('[aria-hidden="true"]')).some(
    (node) => node.closest('nav') === null && node.textContent === title,
  )
}

/** The view saves that the fake API got. */
export const viewSaves = (server: FakeApiServer) =>
  server.requests.filter(
    (request) =>
      request.method === 'PUT' && new URL(request.url).pathname === viewPath,
  )

/** The tab orders of the view saves, through the reader of the chat. */
export function savedOrders(server: FakeApiServer): Promise<WorkspaceTab[][]> {
  return Promise.all(
    viewSaves(server).map(async (request) => [
      ...readView({ view: await request.clone().json() }).tabs,
    ]),
  )
}

/** Lets the replies of the fake API and their renders run. */
export async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}
