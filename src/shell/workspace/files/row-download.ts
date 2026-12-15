import { useCallback } from 'react'
import { useToast } from '@firna/ui/toast'
import {
  downloadFileItem,
  downloadFolderItem,
  downloadResults,
} from '../../../ui/components/files/rowMenuCopy'
import { ZipStopped } from '../../../app/zip-writer'
import type { FileRowTarget } from '../../../files/panel/row-menu'
import { splitPath } from '../../../files/navigation'
import {
  fetchedDownload,
  saveFromMemory,
} from '../../../files/page/fetched-download'
import {
  downloadFolder,
  type FolderDownload,
} from '../../../files/page/folder-download'
import { useOrgServices } from '../../context'
import type { MenuAction } from '../../ui/Menu'
import type { WorkspaceContext } from '../features'
import { useKeptFiles } from './workspace-files'

type Toast = ReturnType<typeof useToast>['toast']

/** The toast of the end of the download of a folder. */
function folderResult(toast: Toast, result: FolderDownload): void {
  if (result.state === 'failed') {
    toast({ title: downloadResults.folderFailed, tone: 'error' })
    return
  }
  if (result.state === 'too-large') {
    toast({ title: downloadResults.tooLarge, tone: 'error' })
    return
  }
  const notes = [
    result.leftOut > 0 ? downloadResults.leftOut(result.leftOut) : null,
    result.limited ? downloadResults.limited : null,
  ].filter((note) => note !== null)
  toast({
    title: downloadResults.saved(result.name),
    description: notes.length > 0 ? notes.join(' ') : undefined,
    tone: notes.length > 0 ? 'warning' : 'success',
  })
}

/**
 * Download of the row menu, the item of a row of All files or Changes that
 * saves its file, or its folder as one zip, as
 * [Download](../../../../docs/protocol/file-row-menu.md#download) says.
 * Both read the download route of each file with the fetch of the org, so
 * the Mac app reads them from its own Worker.
 *
 * A file saves as a Download of its file tab does, and a toast says when
 * it did not start. A folder shows a toast with Cancel while the browser
 * builds its zip from the files that All files lists, then a toast with
 * the result: the files that the zip left out, a list that omits entries,
 * or a failure.
 *
 * The item shows only while the sandbox runs, because the route reads the
 * files from it. A row of Changes for a deleted file has none.
 */
export function useRowDownload(
  context: WorkspaceContext,
): (row: FileRowTarget) => MenuAction[] {
  const services = useOrgServices(context.org.id)
  const files = useKeptFiles(context)
  const { toast, dismiss } = useToast()
  const offered = context.panel === null && !context.readOnly
  const fetch = services.api.fetch

  const downloadFile = useCallback(
    (path: string) => {
      fetchedDownload(fetch, saveFromMemory)(files.client, path)
        .catch(() => false)
        .then((started) => {
          if (!started) {
            toast({ title: downloadResults.fileFailed, tone: 'error' })
          }
        })
    },
    [fetch, files, toast],
  )

  const zipFolder = useCallback(
    (path: string) => {
      const { tree } = files.getSnapshot()
      if (!tree) {
        toast({ title: downloadResults.folderFailed, tone: 'error' })
        return
      }
      const stop = new AbortController()
      const progress = toast({
        title: downloadResults.zipping(splitPath(path).name),
        duration: null,
        dismissible: false,
        action: { label: downloadResults.cancel, onPress: () => stop.abort() },
      })
      downloadFolder({
        fetch,
        client: files.client,
        tree,
        path,
        save: saveFromMemory,
        signal: stop.signal,
      }).then(
        (result) => {
          dismiss(progress)
          folderResult(toast, result)
        },
        (error: unknown) => {
          dismiss(progress)
          if (error instanceof ZipStopped) return
          toast({ title: downloadResults.folderFailed, tone: 'error' })
        },
      )
    },
    [fetch, files, toast, dismiss],
  )

  return useCallback(
    (row: FileRowTarget): MenuAction[] => {
      if (!offered || row.change === 'deleted') return []
      const folder = row.kind === 'directory'
      const { label, icon } = folder ? downloadFolderItem : downloadFileItem
      const onSelect = () =>
        folder ? zipFolder(row.path) : downloadFile(row.path)
      return [{ kind: 'item', label, icon, onSelect }]
    },
    [offered, zipFolder, downloadFile],
  )
}
