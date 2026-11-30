import { useMemo, type ReactNode } from 'react'
import {
  replacesList,
  replacesShownFile,
  type SandboxPanelState,
} from '../../../ui/components/workspace/sandboxNoticeState'
import { useServices } from '../../../app/services'
import { tabKey } from '../../../chat/state/tab-order'
import type { WorkspaceFiles } from '../../../files/model/files-store'
import type {
  FileListKind,
  FilesLayout,
  FilesNavigation,
  FilesTab,
} from '../../../files/navigation'
import { DiffPage } from '../../../files/page/DiffPage'
import { FilePage } from '../../../files/page/FilePage'
import { FilesPanel } from '../../../files/panel/FilesPanel'
import { KeptScroll, scrollTabKey } from '../../../files/ui/kept-scroll'
import type { CommandKey } from '../../../files/ui/LinkTabs'
import { ChecksActions } from '../../../github/BarButtons'
import { ChecksList } from '../../../github/ChecksList'
import { shortcutLabels, useShortcutHint } from '../../shortcuts/shortcut-hints'
import type { WorkspaceContext, WorkspaceFeatures } from '../features'
import { BarKeys } from '../github/bar-keys'
import { useGitHubFeed, useScreenBar } from '../github/WorkspaceGitHub'
import { useHtmlPreview } from '../previews/use-html-preview'
import { SandboxPanel } from '../SandboxNotice'
import { contentState } from '../sandbox-view'
import { useSavedView } from '../saved-view'
import { skillPlace } from '../skills/skill-address'
import { skillTab } from '../skills/skill-navigation'
import { SkillTabPage } from '../skills/SkillTabPage'
import { useAddressLines } from './address-lines'
import { useRowMenuItems } from './copy-path'
import { filesPlace, tabOf } from './files-address'
import {
  useAddressList,
  useFilesNavigation,
  useOpenTab,
} from './files-navigation'
import { pagePlaceholder } from './page-placeholder'
import { useFileTargets, useKeptFiles } from './workspace-files'

/**
 * A file tab or a diff tab as a page, which keeps its tab in the saved view.
 * While the sandbox does not run, the page reads nothing. A sandbox that is
 * stopped or starts, and one whose later start failed, keep the file that
 * the page shows, as they keep the lists, and the page of an HTML file that
 * shows in its frame. Otherwise the state of the sandbox takes the place of
 * the content, which is the wait while it starts. The file tab and the diff
 * tab of an HTML file get its page from the files preview of the workspace.
 */
function TabPage(props: {
  context: WorkspaceContext
  files: WorkspaceFiles
  tab: FilesTab
  navigation: FilesNavigation
  layout: FilesLayout
}) {
  const { tab, context } = props
  useOpenTab(context.savedView, tab)
  const lines = useAddressLines()
  const targets = useFileTargets(context.org.id)
  const htmlPreview = useHtmlPreview(context, tab, props.files)
  const common = {
    files: props.files,
    layout: props.layout,
    navigation: props.navigation,
    placeholder: pagePlaceholder(context),
    keepShown: context.panel !== null && !replacesShownFile(context.panel),
    targets,
  }
  return tab.kind === 'file' ? (
    <FilePage
      {...common}
      htmlPreview={htmlPreview}
      key={tab.path}
      lines={lines}
      tab={tab}
    />
  ) : (
    <DiffPage {...common} htmlPreview={htmlPreview} key={tab.path} tab={tab} />
  )
}

/** The state of the sandbox as a panel of the files. */
function sandboxPanel(
  context: WorkspaceContext,
  state: SandboxPanelState,
): ReactNode {
  return (
    <SandboxPanel
      phone={context.viewport === 'phone'}
      resume={context.resume}
      state={state}
      workspace={context.workspace}
    />
  )
}

/**
 * The state of the sandbox in place of All files and Changes, whatever the
 * workspace saved: while the app refuses its start, with the words of the
 * refusal, and after a failed first start, with Try again on a phone. A
 * sandbox that is stopped or starts, and one whose later start failed, keep
 * the lists, from the copy that the workspace keeps.
 */
function sandboxPlaceholder(context: WorkspaceContext): ReactNode {
  const { panel } = context
  if (!panel || !replacesList(panel, true)) return undefined
  return sandboxPanel(context, panel)
}

/**
 * The state of the sandbox in place of a list that the workspace has not
 * saved. While the sandbox starts, also while a Resume of the visit runs,
 * this is the wait, as at the first start of a new workspace. A refused
 * start and a failed first start already take the place of each list.
 */
function listWait(context: WorkspaceContext): ReactNode {
  const state = contentState(context)
  if (!state || !replacesList(state, false)) return undefined
  return sandboxPanel(context, state)
}

/**
 * The keys of Go to All files, Go to Changes, and Go to Checks, for the
 * tooltips of the tabs of the lists.
 */
function useListKeys(): Partial<Record<FileListKind, CommandKey>> {
  return {
    all: shortcutLabels('All files', useShortcutHint('go-to-all-files')),
    changes: shortcutLabels('Changes', useShortcutHint('go-to-changes')),
    checks: shortcutLabels('Checks', useShortcutHint('go-to-checks')),
  }
}

/**
 * All files, Changes, and Checks, in the right column on desktop and in the
 * Files tab of a phone, where a file or a diff shows as a page. This part
 * reads the kept files that the workspace screen connects. Checks shows the
 * GitHub state of the workspace screen, also while the sandbox shows in
 * place of the lists. On a phone, the actions of the bar top the Checks tab,
 * and their keys run while it shows them. The menu of each row of the
 * lists holds Add to chat and Copy path, as `useRowMenuItems` says. The
 * lists that a stopped sandbox keeps offer Copy path only, because its bar
 * takes the place of the composer.
 */
function FilesPart(props: { context: WorkspaceContext }) {
  const { context } = props
  const files = useKeptFiles(context)
  const navigation = useFilesNavigation(context)
  const rowMenu = useRowMenuItems(context)
  const github = useGitHubFeed()
  const bar = useScreenBar()
  const { now } = useServices()
  const saved = useSavedView(context.savedView)
  const place = filesPlace(context.view)
  useAddressList(context.savedView, place?.kind === 'list' ? place.list : null)
  const tab = tabOf(place)
  const skill = skillPlace(context.view)
  const listKeys = useListKeys()
  const layout = context.viewport === 'phone' ? 'phone' : 'desktop'
  if (layout === 'phone' && tab) {
    return (
      <TabPage
        context={context}
        files={files}
        layout={layout}
        navigation={navigation}
        tab={tab}
      />
    )
  }
  if (layout === 'phone' && skill) {
    return (
      <SkillTabPage
        context={context}
        key={tabKey(skillTab(skill))}
        layout={layout}
        skill={skill}
      />
    )
  }
  const controls = bar?.controls ?? null
  const checks = github ? (
    <>
      {layout === 'phone' ? (
        <>
          <BarKeys controls={controls} />
          <ChecksActions controls={controls} />
        </>
      ) : null}
      <ChecksList github={github} />
    </>
  ) : undefined
  return (
    <FilesPanel
      activeTab={tab}
      checks={checks}
      files={files}
      layout={layout}
      list={place?.kind === 'list' ? place.list : (saved?.fileList ?? 'all')}
      listKeys={listKeys}
      navigation={navigation}
      now={now}
      placeholder={sandboxPlaceholder(context)}
      rowMenu={rowMenu}
      waiting={listWait(context)}
    />
  )
}

/**
 * The file or diff tab of the address, in the centre of a desktop. Each tab
 * keeps its scroll offset in the kept files of the workspace.
 */
function FilesCenter(props: { context: WorkspaceContext; tab: FilesTab }) {
  const { context, tab } = props
  const files = useKeptFiles(context)
  const navigation = useFilesNavigation(context)
  const tabKey = scrollTabKey(tab)
  const kept = useMemo(
    () => ({ places: files.scrollPlaces, tab: tabKey }),
    [files, tabKey],
  )
  return (
    <KeptScroll.Provider value={kept}>
      <TabPage
        context={context}
        files={files}
        layout="desktop"
        navigation={navigation}
        tab={tab}
      />
    </KeptScroll.Provider>
  )
}

/** The Files screens as a part of the workspace: the lists, and their pages on a phone. */
export const filesFeatures: WorkspaceFeatures = {
  files: (context) => <FilesPart context={context} />,
}

/**
 * The file or diff tab of the address, which the kept chat shows in place
 * of the chat of its session on desktop, or null. A phone shows it in the
 * Files tab, and an archived workspace keeps its chat only.
 */
export function filesCenter(context: WorkspaceContext): ReactNode {
  if (context.viewport === 'phone' || context.sandbox === 'archived') {
    return null
  }
  const tab = tabOf(filesPlace(context.view))
  return tab ? <FilesCenter context={context} tab={tab} /> : null
}
