import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import type { FileResponse } from '../../src/shared/generated/FileResponse'
import {
  filterFileResponse,
  type FilterText,
} from '../../src/shared/output-fields'
import { fileBytes } from '../files/content'
import { HttpError } from '../http'

/**
 * The time limit of the read of one agent picture: the time limit of the
 * file read of each sandbox provider. The file read of the runner has no
 * time limit of its own, and the copies of a workspace wait for each read
 * in turn, so a read that gets no reply must end.
 */
const PICTURE_READ_LIMIT_MS = 65_000

/**
 * The file read of the runner that is connected to the workspace object,
 * as the file read of the browser makes it first. It gives null when no
 * runner is connected, so it never reaches the provider of the sandbox.
 */
export type RunnerFileRead = (
  path: string,
  maxBytes: number,
  signal: AbortSignal,
) => Promise<FileResponse | null>

/** The error codes of a read that finds no picture to copy. */
const NO_PICTURE: ReadonlySet<string> = new Set([
  'file_not_found',
  'file_too_large',
])

/**
 * The bytes of the picture file at `path`, as the file read of the browser
 * gives them after the filter `text`, up to the read limit. Null when the
 * copy stores nothing: no runner is connected, the file is missing, empty,
 * or above the read limit, or its label hides a secret value, so the chat
 * shows no picture of it. Each other failure throws.
 */
export async function readAnswerPicture(
  read: RunnerFileRead,
  path: string,
  text: FilterText,
): Promise<Uint8Array | null> {
  let raw: FileResponse | null
  try {
    raw = await read(
      path,
      FILE_READ_MAX_BYTES,
      AbortSignal.timeout(PICTURE_READ_LIMIT_MS),
    )
  } catch (error) {
    if (error instanceof HttpError && NO_PICTURE.has(error.code)) return null
    throw error
  }
  if (!raw) return null
  const file = filterFileResponse(raw, text)
  // A label that is not the real path hides a secret value, as `hidesSecret`
  // of `src/files/model/file-labels.ts` says. The tree then hides the file.
  if ((file.displayPath ?? file.path) !== file.path) return null
  // The chat draws no picture of an empty file, as `fileView` says.
  const bytes = fileBytes(file, FILE_READ_MAX_BYTES)
  return bytes.byteLength > 0 ? bytes : null
}
