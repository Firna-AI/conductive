import { useMemo, type ReactNode } from 'react'
import type { FilesClient } from '../api/files-client'
import { isMarkdown, showsAsPage } from '../code/file-kind'
import { changedLines, deletesFile, parsePatch } from '../diff/parse-patch'
import { labelName, pageLabel, tabHidesSecret } from '../model/file-labels'
import type { WorkspaceFiles } from '../model/files-store'
import type { DiffTab, FilesLayout, FilesNavigation } from '../navigation'
import { useFilesSnapshot } from '../panel/FilesPanel'
import { classes } from '../ui/classes'
import { DiffStat } from '../ui/DiffStat'
import { Loading } from '../ui/EmptyState'
import { ReadError } from '../ui/FileStates'
import { LayoutRoot } from '../ui/layout'
import { DiffContent } from './DiffBody'
import type { FileActionTargets } from './file-actions'
import { ShownFileContent } from './FileBody'
import type { HtmlPreview } from './html-preview'
import { PageHeader } from './PageHeader'
import { useFileActions } from './use-file-actions'
import { useFollowed } from './use-followed'
import { useHtmlPage } from './use-html-page'
import { useShownFile } from './use-shown-file'
import { ViewSwitch } from './ViewSwitch'
import styles from './FilePage.module.css'

const readDiff = (client: FilesClient, path: string, signal: AbortSignal) =>
  client.readDiff(path, signal)

/**
 * The diff of one changed file against the base branch, as a page: a tab
 * of the centre column on desktop, and a page of the Files tab on a phone,
 * with a way back to Changes. It reads the diff again when the changes or
 * the file change.
 *
 * The diff of a Markdown file, and of an HTML file whose file tab has
 * Preview, has a switch between Preview and Diff. Preview shows what the
 * file tab shows in Preview: the file rendered as the file tab reads it,
 * after the diff read and its error, or the page of the HTML file, which
 * has no read limit. Diff, the changed lines, and Copy keep the text of the
 * diff. A deleted file and a binary diff have no file to render, so they
 * have no switch, and their tabs show Diff also when the address names
 * Preview.
 *
 * A diff over the read limit offers no Download. A binary diff links to
 * the file tab in place of Download, and the file tab offers Download
 * when the file fits the limit. A deleted file gets neither. While
 * Changes lists the path, its row gives the changed lines of the header
 * and the deletion, also while a placeholder shows. A path that Changes
 * leaves out takes both from its own diff reply. The header keeps the
 * changed lines, Copy, and Download in both modes.
 */
export function DiffPage(props: {
  files: WorkspaceFiles
  tab: DiffTab
  navigation: FilesNavigation
  layout: FilesLayout
  targets?: FileActionTargets
  /**
   * Shows in place of the diff, such as the state of a sandbox that does not
   * run. The page then reads nothing and offers no Download.
   */
  placeholder?: ReactNode
  /**
   * Keeps a diff that the page already shows, in place of the placeholder,
   * and so a page of an HTML file that shows in its frame.
   */
  keepShown?: boolean
  /**
   * The page of an HTML file, from the shell. Without it, the diff of an
   * HTML file has no Preview.
   */
  htmlPreview?: HtmlPreview
}) {
  const { files, tab, navigation, placeholder } = props
  const snapshot = useFilesSnapshot(files)
  const changed = snapshot.changes?.files.find((file) => file.path === tab.path)
  const { state: read, retry } = useFollowed(
    files,
    readDiff,
    tab.path,
    !placeholder,
  )
  const kept = props.keepShown === true && read?.status === 'ready'
  const state = !placeholder || kept ? read : null
  const actions = useFileActions(files.client, tab.path, props.targets)
  const diff = state?.status === 'ready' ? state.value : null
  const label = pageLabel(snapshot, tab.path, 'diff', diff)
  const rows = useMemo(() => (diff ? parsePatch(diff.patch) : []), [diff])
  const failed = state?.status === 'failed' ? state.error.kind : null
  // A binary diff has no new text for a file that exists either, so only
  // its patch header tells a deletion when Changes does not list the path.
  const deleted =
    (diff !== null && !diff.binary && diff.newContent === null) ||
    (changed
      ? changed.change === 'deleted'
      : diff?.binary === true && deletesFile(diff.patch))
  const lines = changed ?? (diff && !diff.binary ? changedLines(rows) : null)
  const download =
    placeholder ||
    failed === 'not-found' ||
    failed === 'too-large' ||
    deleted ||
    diff?.binary
      ? undefined
      : actions.download
  const newText = diff && !diff.binary ? diff.newContent : null
  const markdown = isMarkdown(tab.path)
  const html =
    props.htmlPreview !== undefined &&
    showsAsPage(tab.path) &&
    !tabHidesSecret(tab.path, label)
  const switches = (markdown || html) && !deleted && diff?.binary !== true
  const preview = switches && tab.mode === 'preview'
  // Preview of a Markdown file reads the file, as its file tab does.
  const markdownPreview = markdown && preview
  const file = useShownFile(files, tab.path, {
    reads: markdownPreview,
    placeholder: Boolean(placeholder),
    keepShown: props.keepShown === true,
  })
  const page = html && preview ? props.htmlPreview : undefined
  const shownPage = useHtmlPage(page, {
    placeholder: Boolean(placeholder),
    keepShown: props.keepShown === true,
    missing: failed === 'not-found',
  })
  // A placeholder takes the place of a Preview that shows nothing yet.
  const waits = page !== undefined || (markdownPreview && !file.state)
  let body: ReactNode = <Loading label="Opening the diff" />
  if (shownPage) {
    body = shownPage.body
  } else if (placeholder && (waits || !state)) {
    body = placeholder
  } else if (state?.status === 'failed' && state.error.kind !== 'aborted') {
    body = <ReadError error={state.error} onRetry={retry} subject="diff" />
  } else if (markdownPreview && diff) {
    body = (
      <ShownFileContent
        file={file}
        mode="preview"
        name={labelName(label)}
        onDownload={download}
        path={tab.path}
      />
    )
  } else if (diff) {
    body = (
      <DiffContent
        deleted={deleted}
        diff={diff}
        navigation={navigation}
        path={tab.path}
        rows={rows}
      />
    )
  }
  const below = shownPage?.below === true
  return (
    <LayoutRoot
      className={classes(styles.page, below && styles.headerOnly)}
      label={labelName(label)}
      layout={props.layout}
    >
      <PageHeader
        back={
          props.layout === 'phone'
            ? { label: 'Changes', to: { kind: 'list', list: 'changes' } }
            : undefined
        }
        downloading={actions.downloading}
        diff
        meta={
          lines ? (
            <DiffStat added={lines.added} removed={lines.removed} />
          ) : undefined
        }
        navigation={navigation}
        onCopy={newText === null ? undefined : () => actions.copy(newText)}
        label={label}
        onDownload={download}
        pageActions={shownPage?.actions}
        path={tab.path}
        status={actions.status}
        viewSwitch={
          switches ? (
            <ViewSwitch
              mode={preview ? 'preview' : 'diff'}
              onChange={(mode) =>
                navigation.navigate(
                  mode === 'preview'
                    ? { kind: 'diff', path: tab.path, mode }
                    : { kind: 'diff', path: tab.path },
                )
              }
              other="diff"
            />
          ) : undefined
        }
      />
      {/* A kept frame draws nothing in place, but it must still render. */}
      {below ? body : <div className={styles.body}>{body}</div>}
    </LayoutRoot>
  )
}
