import { useMemo } from 'react'
import type { FileResponse } from '../../shared/generated/FileResponse'
import type { FilesClient } from '../api/files-client'
import type { WorkspaceFiles } from '../model/files-store'
import { fileText, type FileText } from '../model/file-text'
import type { Loaded } from '../model/resource-loader'
import type { FileMode } from '../navigation'
import { fileView, isDrawing, type FileView } from './file-view'
import { useFollowed } from './use-followed'

const readFile = (client: FilesClient, path: string, signal: AbortSignal) =>
  client.readFile(path, signal)

/** The read of the file that a page shows, and what the page shows of it. */
export interface ShownFile {
  /** The read, or null while a placeholder takes its place. */
  state: Loaded<FileResponse> | null
  /** The reply of the read while it is ready, or null. */
  reply: FileResponse | null
  /** The picture, the text, or the binary mark of the reply, or null. */
  view: FileView | null
  /** The available text for Copy, including the source of an SVG picture. */
  text: Extract<FileText, { kind: 'text' }> | null
  /** Reads the file again, as Try again does. */
  retry: () => void
}

/**
 * The file at `path` as the file tab reads it, from the disk of the cloud
 * computer. The file page shows it, and so does the Preview of the diff
 * tab of a Markdown file, because the text of a diff is the form that Git
 * stores, which differs from the file for a link or a Git filter. The hook
 * reads the file while `reads` is on, and again when an event changes it.
 * While a placeholder shows, it reads nothing and shows no read, unless
 * `keepShown` keeps a read that is ready.
 */
export function useShownFile(
  files: WorkspaceFiles,
  path: string,
  options: {
    reads: boolean
    placeholder: boolean
    keepShown: boolean
    mode: FileMode
  },
): ShownFile {
  const { state: read, retry } = useFollowed(
    files,
    readFile,
    path,
    options.reads && !options.placeholder,
  )
  const kept = options.keepShown && read?.status === 'ready'
  const state = !options.placeholder || kept ? read : null
  const reply = state?.status === 'ready' ? state.value : null
  const drawing = isDrawing(path)
  const source = useMemo(
    () => (drawing && reply ? fileText(reply) : null),
    [drawing, reply],
  )
  const view = useMemo(() => {
    if (source && options.mode === 'source') return source
    return reply ? fileView(path, reply) : null
  }, [options.mode, path, reply, source])
  const text =
    view?.kind === 'text' ? view : source?.kind === 'text' ? source : null
  return { state, reply, view, text, retry }
}
