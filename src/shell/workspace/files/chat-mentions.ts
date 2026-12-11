import { useContext, useEffect, useMemo } from 'react'
import type {
  ChatMentions,
  SkillTabs,
} from '../../../chat/mentions/MentionsContext'
import type { WorkspaceFiles } from '../../../files/model/files-store'
import type { ChatStoredPictures } from '../../../chat/links/stored-pictures'
import {
  createPictureReads,
  type PictureReads,
} from '../../../files/page/picture-reads'
import type { FilesNavigation, FilesTarget } from '../../../files/navigation'
import type { FileEntry } from '../../../shared/generated/FileEntry'
import type { LineRange } from '../../../shared/line-target'
import { PanelContext } from '../../layout/panels'
import type { WorkspaceContext } from '../features'
import { useKeptFiles } from './workspace-files'

type MentionsWorkspace = Pick<
  WorkspaceContext,
  'viewport' | 'sandbox' | 'panel' | 'resumingAtOpen' | 'skills'
>

/**
 * Shares the cache and the limit of two reads at once between the live and
 * the stored reads, while the tab keeps the workspace's files and chat.
 */
const pictureReaders = new WeakMap<WorkspaceFiles, PictureReads>()

function picturesOf(files: WorkspaceFiles): PictureReads {
  const known = pictureReaders.get(files)
  if (known) return known
  const reader = createPictureReads(files.client)
  pictureReaders.set(files, reader)
  return reader
}

/**
 * Drops the picture reads of the files of a workspace: each read that runs
 * or waits ends, and each picture that they kept goes. A later reader of
 * the files is a new one.
 */
function dropPictures(files: WorkspaceFiles): void {
  pictureReaders.get(files)?.close()
  pictureReaders.delete(files)
}

/**
 * Whether the cloud computer of the workspace runs for the chat: it is
 * ready, no part shows its state in place of its content, and no resume of
 * the open runs. Only then the chat reads live files, and a press on a
 * picture or on the chip of an attached image opens the file tab.
 */
export function picturesRun(
  context: Pick<WorkspaceContext, 'sandbox' | 'panel' | 'resumingAtOpen'>,
): boolean {
  return (
    context.sandbox === 'ready' &&
    context.panel === null &&
    !context.resumingAtOpen
  )
}

/**
 * The stored pictures of the chat, in each state of the cloud computer,
 * also in an archived workspace, which has no files of its own for the
 * chat. Their reads share the cache and the limit of the live reads. From
 * the removal of the workspace on, the chat has none, in each render, also
 * in a tab that opens the workspace or returns to it after the removal.
 * The reads of the workspace then go, with each picture that they kept,
 * as "Removed workspaces" says.
 */
export function useStoredPictureReads(
  context: WorkspaceContext,
): ChatStoredPictures | undefined {
  const files = useKeptFiles(context)
  const running = picturesRun(context)
  const { removed } = context
  useEffect(() => {
    if (removed) dropPictures(files)
  }, [files, removed])
  return useMemo(
    () => (removed ? undefined : { reads: picturesOf(files), running }),
    [files, running, removed],
  )
}

/**
 * The page of a chip: the file, or All files for a folder. A file with
 * lines opens as text, also a Markdown file, because only the text has
 * line numbers.
 */
function chipTarget(entry: FileEntry, lines?: LineRange): FilesTarget {
  return entry.kind === 'directory'
    ? { kind: 'list', list: 'all' }
    : { kind: 'file', path: entry.path, mode: lines ? 'source' : 'preview' }
}

/**
 * The files that the composer lists after `@`, the skills that it lists
 * after `/`, and the pages of the chips. A file opens as a press in All
 * files opens it. A folder shows All files with the folder open, in the
 * right column on desktop, which then shows. A skill opens its skill tab
 * through `skillTabs`.
 */
export function useMentions(
  context: MentionsWorkspace,
  files: WorkspaceFiles | null,
  navigation: FilesNavigation,
  skillTabs: SkillTabs,
): ChatMentions | undefined {
  const panels = useContext(PanelContext)
  const phone = context.viewport === 'phone'
  const { skills } = context
  const pictures = files && picturesRun(context) ? picturesOf(files) : undefined
  return useMemo(() => {
    if (!files) return undefined
    return {
      files,
      skills,
      skillTabs,
      pictures,
      openFile: (path, lines) =>
        navigation.navigate(
          { kind: 'file', path, mode: lines ? 'source' : 'preview' },
          lines,
        ),
      showFolder: (path) => {
        files.revealFolder(path)
        if (!phone) panels?.rightShown.set(true)
        navigation.navigate({ kind: 'list', list: 'all' })
      },
      href: (entry, lines) => navigation.href(chipTarget(entry, lines), lines),
    }
  }, [files, skills, skillTabs, navigation, panels, phone, pictures])
}
