import type { DiffResponse } from '../../shared/generated/DiffResponse'
import type { FilesClient } from '../api/files-client'
import type { FilesError } from '../api/files-errors'
import type { WorkspaceFiles } from '../model/files-store'
import type { Loaded } from '../model/resource-loader'
import { useFollowed } from './use-followed'

const readDiff = (client: FilesClient, path: string, signal: AbortSignal) =>
  client.readDiff(path, signal)

/** The read of the diff that a diff page shows. */
export interface ShownDiff {
  /** The last read of the path, also while a placeholder takes its place. */
  read: Loaded<DiffResponse> | null
  /** The read that the page shows, or null while a placeholder shows. */
  state: Loaded<DiffResponse> | null
  /** The reply that the page shows, or null. */
  diff: DiffResponse | null
  /** The failure of the read that the page shows, or null. */
  error: Exclude<FilesError, { kind: 'aborted' }> | null
  /** Reads the diff again, as Try again does. */
  retry: () => void
}

/**
 * The diff of `path` against the base branch, read again when the changes
 * or the file change. While a placeholder shows, it reads nothing and shows
 * no read, unless `keepShown` keeps a reply that is ready.
 */
export function useShownDiff(
  files: WorkspaceFiles,
  path: string,
  options: { placeholder: boolean; keepShown: boolean },
): ShownDiff {
  const { state: read, retry } = useFollowed(
    files,
    readDiff,
    path,
    !options.placeholder,
  )
  const kept = options.keepShown && read?.status === 'ready'
  const state = !options.placeholder || kept ? read : null
  const diff = state?.status === 'ready' ? state.value : null
  const error =
    state?.status === 'failed' && state.error.kind !== 'aborted'
      ? state.error
      : null
  return { read, state, diff, error, retry }
}
