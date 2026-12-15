import { ATTACHMENT_MAX_BYTES } from '../shared/messages'
import {
  entriesOf,
  fileOf,
  isFileEntry,
  isFolderEntry,
  type DroppedFolderEntry,
} from './folder-entries'
import {
  stopIf,
  ZIP_FLUSH_BYTES,
  ZipStopped,
  ZipTooLarge,
  ZipWriter,
  type ZipLimits,
} from './zip-writer'

/**
 * The zip of one dropped folder. A zip over the size limit gives only its
 * name, and a folder that the browser cannot read gives only its own name.
 */
export type FolderZip =
  | { state: 'zipped'; file: File }
  | { state: 'too-large'; name: string }
  | { state: 'unreadable'; name: string }

/** Adds a folder and everything in it, under its path in the zip. */
async function addFolder(
  writer: ZipWriter,
  folder: DroppedFolderEntry,
  path: string,
  signal: AbortSignal,
): Promise<void> {
  writer.folder(path)
  for (const entry of await entriesOf(folder)) {
    stopIf(signal)
    const inner = `${path}/${entry.name}`
    if (isFolderEntry(entry)) await addFolder(writer, entry, inner, signal)
    else if (isFileEntry(entry)) {
      await writer.file(inner, await fileOf(entry), signal)
    }
  }
}

/**
 * Zips one dropped folder in the browser, so that it uploads as one file.
 * The zip holds the folder itself, with each file and each folder in it,
 * also hidden ones and empty folders. It compresses each file in chunks, so
 * the page stays responsive, and it stops as soon as the zip passes the size
 * limit of an attachment. The zip file is made of blobs, so the page never
 * holds the whole zip. A stopped signal throws `ZipStopped`. A test can give
 * smaller `limits`.
 */
export async function zipFolder(
  folder: DroppedFolderEntry,
  signal: AbortSignal,
  limits: Partial<ZipLimits> = {},
): Promise<FolderZip> {
  const writer = new ZipWriter({
    maxBytes: limits.maxBytes ?? ATTACHMENT_MAX_BYTES,
    flushBytes: limits.flushBytes ?? ZIP_FLUSH_BYTES,
  })
  const name = `${folder.name}.zip`
  try {
    await addFolder(writer, folder, folder.name, signal)
    return {
      state: 'zipped',
      file: new File(writer.end(), name, { type: 'application/zip' }),
    }
  } catch (error) {
    writer.stop()
    if (error instanceof ZipStopped) throw error
    if (error instanceof ZipTooLarge) return { state: 'too-large', name }
    return { state: 'unreadable', name: folder.name }
  }
}
