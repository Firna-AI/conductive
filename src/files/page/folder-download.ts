import {
  stopIf,
  ZIP_FLUSH_BYTES,
  ZipStopped,
  ZipTooLarge,
  ZipWriter,
  type ZipLimits,
} from '../../app/zip-writer'
import type { FileEntry } from '../../shared/generated/FileEntry'
import type { FetchLike, FilesClient } from '../api/files-client'
import { hidesSecret } from '../model/file-labels'
import type { FileTree } from '../model/tree-model'
import { splitPath } from '../navigation'
import type { SaveFile } from './fetched-download'

/**
 * The most bytes of the zip of a folder: 1 GiB. The zip has no 64-bit
 * records, so it can never pass 4 GiB, and the browser keeps the whole zip
 * until it saves it.
 */
const FOLDER_ZIP_MAX_BYTES = 1_073_741_824

/** The files that the download reads at the same time. */
const READS_AT_ONCE = 4

/**
 * The result of the download of a folder. A saved zip counts the files that
 * it leaves out, and says whether the tree report omits entries, so the zip
 * can lack files that the list does not show.
 */
export type FolderDownload =
  | { state: 'saved'; name: string; leftOut: number; limited: boolean }
  | { state: 'too-large'; name: string }
  | { state: 'failed'; name: string }

export interface FolderDownloadInput {
  /** The fetch of the org, which reads the download route of each file. */
  fetch: FetchLike
  client: FilesClient
  /** The tree of All files, which names the files of the folder. */
  tree: FileTree
  /** The real path of the folder, such as `src/lib`. */
  path: string
  save: SaveFile
  signal: AbortSignal
  /** Smaller limits for a test. */
  limits?: Partial<ZipLimits>
}

/** An entry of the folder, under its path in the zip. */
interface ZipItem {
  entry: FileEntry
  zipPath: string
}

function byPath(left: ZipItem, right: ZipItem): number {
  if (left.zipPath === right.zipPath) return 0
  return left.zipPath < right.zipPath ? -1 : 1
}

/**
 * The entries inside a folder, in the order of their paths, under the name
 * of the folder. An entry whose label hides a secret value stays out, so
 * the zip holds no path with a secret value.
 */
function folderItems(
  tree: FileTree,
  path: string,
  name: string,
): { items: ZipItem[]; hidden: number } {
  const prefix = `${path}/`
  const items: ZipItem[] = []
  let hidden = 0
  for (const entry of tree.entries.values()) {
    if (!entry.path.startsWith(prefix)) continue
    if (hidesSecret(entry)) {
      if (entry.kind === 'file') hidden += 1
      continue
    }
    items.push({ entry, zipPath: `${name}/${entry.path.slice(prefix.length)}` })
  }
  return { items: items.sort(byPath), hidden }
}

/**
 * A read of one file: its content, `refused` when the route refuses the
 * file with a 4xx status, as for a file over the read limit or a removed
 * file, or `failed` when the route or the network fails, as when the cloud
 * computer stops.
 */
type FileRead = Blob | 'refused' | 'failed'

/** A read failed, so the zip would lack files for no reason of their own. */
class ReadFailed extends Error {}

/**
 * Reads one file from the download route. It never throws, so a read that
 * nobody waits for anymore fails quietly.
 */
async function readFile(
  input: FolderDownloadInput,
  path: string,
  signal: AbortSignal,
): Promise<FileRead> {
  try {
    const response = await input.fetch(input.client.downloadHref(path), {
      signal,
    })
    if (response.ok) return await response.blob()
    return response.status >= 400 && response.status < 500
      ? 'refused'
      : 'failed'
  } catch {
    return 'failed'
  }
}

/**
 * Reads the files of a list in their order, with up to `READS_AT_ONCE`
 * reads at the same time. `next` gives the read of the next file. A read
 * that ends starts the read `READS_AT_ONCE` places after it.
 */
function orderedReads(
  input: FolderDownloadInput,
  paths: readonly string[],
  signal: AbortSignal,
): { next: () => Promise<FileRead> } {
  const reads: Promise<FileRead>[] = []
  const start = (index: number) => {
    if (index < paths.length)
      reads[index] = readFile(input, paths[index], signal)
  }
  for (let index = 0; index < READS_AT_ONCE; index += 1) start(index)
  let taken = 0
  return {
    next: () => {
      const index = taken
      taken += 1
      // The next read starts when this one ends, so no more than
      // `READS_AT_ONCE` reads run at a time.
      return reads[index].then((read) => {
        start(index + READS_AT_ONCE)
        return read
      })
    },
  }
}

/**
 * Downloads a folder of All files as one zip, which the browser builds. The
 * zip holds the folder under its name, with each file and folder that the
 * tree lists inside it, in the order of their paths. Each file comes from
 * the download route of one file, so it has the content of a Download of
 * its file tab. The zip leaves out each file whose label hides a secret
 * value and each file that the route refuses, such as a file over the read
 * limit, and counts them. When the route refuses every file, or a read
 * fails for another reason, such as a stopped cloud computer, the download
 * fails and saves nothing. A stopped signal stops the reads at once and
 * throws `ZipStopped`.
 */
export async function downloadFolder(
  input: FolderDownloadInput,
): Promise<FolderDownload> {
  const { tree, path, signal } = input
  stopIf(signal)
  const folder = splitPath(path).name
  const name = `${folder}.zip`
  const { items, hidden } = folderItems(tree, path, folder)
  const files = items.filter((item) => item.entry.kind === 'file')
  const writer = new ZipWriter({
    maxBytes: input.limits?.maxBytes ?? FOLDER_ZIP_MAX_BYTES,
    flushBytes: input.limits?.flushBytes ?? ZIP_FLUSH_BYTES,
  })
  const pending = new AbortController()
  const stopReads = () => pending.abort()
  signal.addEventListener('abort', stopReads)
  const reads = orderedReads(
    input,
    files.map((item) => item.entry.path),
    pending.signal,
  )
  let refused = 0
  try {
    writer.folder(folder)
    for (const item of items) {
      stopIf(signal)
      if (item.entry.kind === 'directory') {
        writer.folder(item.zipPath)
        continue
      }
      const file = await reads.next()
      stopIf(signal)
      if (file === 'failed') throw new ReadFailed()
      if (file === 'refused') refused += 1
      else await writer.file(item.zipPath, file, signal)
    }
    if (files.length > 0 && refused === files.length) {
      writer.stop()
      return { state: 'failed', name }
    }
    input.save(new Blob(writer.end(), { type: 'application/zip' }), name)
    const limited = (tree.omittedEntryCount ?? 0) > 0
    return { state: 'saved', name, leftOut: hidden + refused, limited }
  } catch (error) {
    writer.stop()
    if (error instanceof ZipStopped) throw error
    if (error instanceof ZipTooLarge) return { state: 'too-large', name }
    return { state: 'failed', name }
  } finally {
    signal.removeEventListener('abort', stopReads)
    pending.abort()
  }
}
