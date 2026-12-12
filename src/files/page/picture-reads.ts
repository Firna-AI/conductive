import type { ChatPictureKey } from '../../shared/chat-pictures'
import type { FilesClient } from '../api/files-client'
import { fileView, pictureFormatOfType, pictureType } from './file-view'

/** A read that failed, which keeps the file link. */
type Failed = { status: 'failed' }

/** The picture bytes of a file read, or a result that keeps the file link. */
export type PictureRead = { status: 'picture'; address: string } | Failed

/**
 * What the read of a stored picture gave: its bytes as an address of the
 * format that the reply names, with whether that format is a drawing, such
 * as an SVG file; `missing` when the app keeps no stored picture for the
 * key; or a failure, also for a reply of no picture format.
 */
export type StoredPictureRead =
  | { status: 'picture'; address: string; drawing: boolean }
  | Failed
  | { status: 'missing' }

/**
 * One chat's live picture reads. Paths are real file paths from its tree.
 * The results are kept for each path and each `message`, such as the ID of
 * an agent message, so that a newer answer reads a reused file name again.
 */
export interface ChatPictures {
  read(
    path: string,
    signal: AbortSignal,
    message?: string,
  ): Promise<PictureRead>
}

/**
 * One chat's reads of stored pictures, which the app keeps outside the cloud
 * computer, so they read in each state of the cloud computer. The reply
 * gives the format of the picture, so a read needs only the key.
 */
export interface StoredPictures {
  readStored(
    key: ChatPictureKey,
    signal: AbortSignal,
  ): Promise<StoredPictureRead>
}

/** The picture reads of one chat, live and stored, which end together. */
export interface PictureReads extends ChatPictures, StoredPictures {
  /**
   * Cancels each read that runs or waits, which then gives each caller a
   * failure, and forgets each kept result. So no picture that the reads
   * kept shows again, and a later read reads again.
   */
  close(): void
}

type PictureClient = Pick<FilesClient, 'readFile' | 'readChatPicture'>

/** A read in the queue of the two slots. */
interface QueuedRead {
  started: boolean
  /** Runs the read. Its end frees its slot and starts the next read. */
  start: () => void
}

/** A read of one key that runs or waits, with the callers that wait. */
interface PendingRead<T> extends QueuedRead {
  controller: AbortController
  waiters: Set<(result: T | Failed) => void>
}

/** The results that one kind of read keeps, and its reads that run or wait. */
interface ReadKind<T> {
  results: Map<string, T>
  pending: Map<string, PendingRead<T>>
  /** Whether the reads keep this result for the next caller. */
  keeps: (result: T) => boolean
}

const failed: Failed = { status: 'failed' }
const missing: StoredPictureRead = { status: 'missing' }

async function readLive(
  client: PictureClient,
  path: string,
  signal: AbortSignal,
): Promise<PictureRead> {
  try {
    const result = await client.readFile(path, signal)
    if (!result.ok || signal.aborted) return failed
    const view = fileView(path, result.value)
    return view.kind === 'picture'
      ? { status: 'picture', address: view.address }
      : failed
  } catch {
    return failed
  }
}

/**
 * The bytes of a stored picture as a `data:` address of the media type of
 * the reply, which the Worker took from the file when it stored the
 * picture. So the content security policy does not change. A reply of a
 * type of no picture format fails.
 */
async function readStored(
  client: PictureClient,
  key: ChatPictureKey,
  signal: AbortSignal,
): Promise<StoredPictureRead> {
  try {
    const result = await client.readChatPicture(key, signal)
    if (signal.aborted) return failed
    if (!result.ok) return result.error.kind === 'not-found' ? missing : failed
    const { mediaType, content } = result.value
    const format = pictureFormatOfType(mediaType)
    if (!format) return failed
    const address = `data:${format.type};base64,${content}`
    return { status: 'picture', address, drawing: format.drawing }
  } catch {
    return failed
  }
}

/** The key of a stored picture in the reads. No key part holds a NUL. */
function storedKey(key: ChatPictureKey): string {
  return key.kind === 'attachment'
    ? `attachment\0${key.fileId}`
    : `answer\0${key.messageId}\0${key.address}`
}

function readKind<T>(keeps: (result: T) => boolean): ReadKind<T> {
  return { results: new Map(), pending: new Map(), keeps }
}

/** Ends each read of a kind with a failure, and forgets its results. */
function cancelReads<T>(kind: ReadKind<T>): void {
  kind.results.clear()
  for (const request of kind.pending.values()) {
    request.controller.abort()
    for (const finish of [...request.waiters]) finish(failed)
  }
  kind.pending.clear()
}

/**
 * Reads at most two pictures at once, live files and stored pictures
 * together, in queue order. A started live read keeps its result for its
 * path and its message, including a failure. A stored read keeps only a
 * picture, so a stored picture that a later copy writes still shows, and a
 * failed read runs again. Callers share a read but abort their own wait.
 * The last abort cancels the read and keeps no result, so a later caller
 * reads again, such as after a switch of session tabs. The cancelled read
 * keeps its slot until it settles. A queued read with no callers is removed
 * without a result, so it can queue again. The file client enforces the
 * read limit of the routes. No read starts a sandbox.
 */
export function createPictureReads(client: PictureClient): PictureReads {
  const live = readKind<PictureRead>(() => true)
  const stored = readKind<StoredPictureRead>(
    (result) => result.status === 'picture',
  )
  const queue: QueuedRead[] = []
  let running = 0

  function startWaiting(): void {
    while (running < 2 && queue.length > 0) {
      const next = queue.shift()
      if (!next) return
      next.started = true
      running += 1
      next.start()
    }
  }

  /** A new read of `key` of a kind, at the end of the queue. */
  function queued<T>(
    kind: ReadKind<T>,
    key: string,
    run: (signal: AbortSignal) => Promise<T>,
  ): PendingRead<T> {
    const controller = new AbortController()
    const request: PendingRead<T> = {
      controller,
      started: false,
      waiters: new Set(),
      start: () => {
        void run(controller.signal).then((result) => {
          const aborted = controller.signal.aborted
          if (!aborted && kind.keeps(result)) kind.results.set(key, result)
          if (kind.pending.get(key) === request) kind.pending.delete(key)
          running -= 1
          request.waiters.forEach((finish) => finish(result))
          startWaiting()
        })
      },
    }
    kind.pending.set(key, request)
    queue.push(request)
    return request
  }

  function enqueue<T>(
    kind: ReadKind<T>,
    key: string,
    run: (signal: AbortSignal) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T | Failed> {
    if (signal.aborted) return Promise.resolve(failed)
    const known = kind.results.get(key)
    if (known !== undefined) return Promise.resolve(known)
    const waiting = kind.pending.get(key) ?? queued(kind, key, run)
    return new Promise((resolve) => {
      const finish = (result: T | Failed) => {
        signal.removeEventListener('abort', abort)
        waiting.waiters.delete(finish)
        resolve(result)
      }
      const abort = () => {
        finish(failed)
        if (waiting.waiters.size > 0) return
        kind.pending.delete(key)
        if (waiting.started) waiting.controller.abort()
        else queue.splice(queue.indexOf(waiting), 1)
      }
      waiting.waiters.add(finish)
      signal.addEventListener('abort', abort, { once: true })
      startWaiting()
    })
  }

  return {
    read(path, signal, message) {
      if (!pictureType(path)) return Promise.resolve(failed)
      // A path holds no NUL character, so the key names one pair.
      const key = message === undefined ? path : `${message}\0${path}`
      return enqueue(
        live,
        key,
        (aborted) => readLive(client, path, aborted),
        signal,
      )
    },
    readStored(key, signal) {
      return enqueue(
        stored,
        storedKey(key),
        (aborted) => readStored(client, key, aborted),
        signal,
      )
    },
    close() {
      // A read that waits for a slot never starts. A started read keeps its
      // slot until it settles.
      queue.length = 0
      cancelReads(live)
      cancelReads(stored)
    },
  }
}
