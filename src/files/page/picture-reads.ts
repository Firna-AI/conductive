import type { ChatPictureKey } from '../../shared/chat-pictures'
import type { FilesClient } from '../api/files-client'
import { fileView, pictureType } from './file-view'

/** The picture bytes of a file read, or a result that keeps the file link. */
export type PictureRead =
  { status: 'picture'; address: string } | { status: 'failed' }

/**
 * What the read of a stored picture gave: its bytes, `missing` when the app
 * keeps no stored picture for the key, or a failure.
 */
export type StoredPictureRead = PictureRead | { status: 'missing' }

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
 * computer, so they read in each state of the cloud computer. `name` is the
 * name or the path of the file, whose extension gives the format, as for a
 * live read.
 */
export interface StoredPictures {
  readStored(
    key: ChatPictureKey,
    name: string,
    signal: AbortSignal,
  ): Promise<StoredPictureRead>
}

type PictureClient = Pick<FilesClient, 'readFile' | 'readChatPicture'>

interface PendingPicture {
  key: string
  run: (signal: AbortSignal) => Promise<StoredPictureRead>
  /** Whether the reads keep this result for the next caller. */
  keeps: (result: StoredPictureRead) => boolean
  controller: AbortController
  started: boolean
  waiters: Set<(result: StoredPictureRead) => void>
}

const failed: PictureRead = { status: 'failed' }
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
 * The bytes of a stored picture as a `data:` address, with the media type
 * that the extension of `type` gives, as for a live read. So the content
 * security policy does not change.
 */
async function readStored(
  client: PictureClient,
  key: ChatPictureKey,
  type: string,
  signal: AbortSignal,
): Promise<StoredPictureRead> {
  try {
    const result = await client.readChatPicture(key, signal)
    if (signal.aborted) return failed
    if (!result.ok) return result.error.kind === 'not-found' ? missing : failed
    const { content } = result.value
    if (content === '') return failed
    return { status: 'picture', address: `data:${type};base64,${content}` }
  } catch {
    return failed
  }
}

/** The key of a stored picture in the reads. No key part holds a NUL. */
function storedKey(key: ChatPictureKey): string {
  return key.kind === 'attachment'
    ? `stored\0attachment\0${key.fileId}`
    : `stored\0answer\0${key.messageId}\0${key.address}`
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
export function createPictureReads(
  client: PictureClient,
): ChatPictures & StoredPictures {
  const results = new Map<string, StoredPictureRead>()
  const pending = new Map<string, PendingPicture>()
  const queue: PendingPicture[] = []
  let running = 0

  function startWaiting(): void {
    while (running < 2 && queue.length > 0) {
      const next = queue.shift()
      if (!next) return
      next.started = true
      running += 1
      void next.run(next.controller.signal).then((result) => {
        const aborted = next.controller.signal.aborted
        if (!aborted && next.keeps(result)) results.set(next.key, result)
        if (pending.get(next.key) === next) pending.delete(next.key)
        running -= 1
        next.waiters.forEach((finish) => finish(result))
        startWaiting()
      })
    }
  }

  function enqueue(
    key: string,
    run: PendingPicture['run'],
    keeps: PendingPicture['keeps'],
    signal: AbortSignal,
  ): Promise<StoredPictureRead> {
    if (signal.aborted) return Promise.resolve(failed)
    const known = results.get(key)
    if (known) return Promise.resolve(known)
    let request = pending.get(key)
    if (!request) {
      request = {
        key,
        run,
        keeps,
        controller: new AbortController(),
        started: false,
        waiters: new Set(),
      }
      pending.set(key, request)
      queue.push(request)
    }
    const waiting = request
    return new Promise((resolve) => {
      const finish = (result: StoredPictureRead) => {
        signal.removeEventListener('abort', abort)
        waiting.waiters.delete(finish)
        resolve(result)
      }
      const abort = () => {
        finish(failed)
        if (waiting.waiters.size > 0) return
        pending.delete(key)
        if (waiting.started) waiting.controller.abort()
        else queue.splice(queue.indexOf(waiting), 1)
      }
      waiting.waiters.add(finish)
      signal.addEventListener('abort', abort, { once: true })
      startWaiting()
    })
  }

  return {
    async read(path, signal, message) {
      if (!pictureType(path)) return failed
      // A path holds no NUL character, so the key names one pair.
      const key =
        message === undefined ? `live\0${path}` : `live\0${message}\0${path}`
      const result = await enqueue(
        key,
        (aborted) => readLive(client, path, aborted),
        () => true,
        signal,
      )
      return result.status === 'missing' ? failed : result
    },
    readStored(key, name, signal) {
      const type = pictureType(name)
      if (!type) return Promise.resolve(failed)
      return enqueue(
        storedKey(key),
        (aborted) => readStored(client, key, type, aborted),
        (result) => result.status === 'picture',
        signal,
      )
    },
  }
}
