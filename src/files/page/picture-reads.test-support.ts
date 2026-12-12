import { vi } from 'vitest'
import type {
  ChatPictureKey,
  ChatPictureResponse,
} from '../../shared/chat-pictures'
import type { FileResponse } from '../../shared/generated/FileResponse'
import type { FilesResult } from '../api/files-errors'
import { deferred } from '../files-test-kit'
import { createPictureReads } from './picture-reads'

export function pictureReply(path: string): FilesResult<FileResponse> {
  return {
    ok: true,
    value: {
      path,
      encoding: 'base64',
      mediaType: 'application/octet-stream',
      sizeBytes: 1,
      content: 'AA==',
    },
  }
}

/** A stored read that a test of live reads never makes. */
export function noStoredRead(): Promise<FilesResult<ChatPictureResponse>> {
  return Promise.reject(new Error('The test reads no stored picture'))
}

/** The reply of a stored picture of `mediaType` with the bytes `AA==`. */
export function storedReply(
  mediaType = 'image/png',
): FilesResult<ChatPictureResponse> {
  return { ok: true, value: { mediaType, content: 'AA==' } }
}

export function controlledPictures() {
  const requests: {
    path: string
    signal: AbortSignal | undefined
    reply: ReturnType<typeof deferred<FilesResult<FileResponse>>>
  }[] = []
  const readFile = vi.fn((path: string, signal?: AbortSignal) => {
    const reply = deferred<FilesResult<FileResponse>>()
    requests.push({ path, signal, reply })
    return reply.promise
  })
  const stored: {
    key: ChatPictureKey
    signal: AbortSignal | undefined
    reply: ReturnType<typeof deferred<FilesResult<ChatPictureResponse>>>
  }[] = []
  const readChatPicture = vi.fn((key: ChatPictureKey, signal?: AbortSignal) => {
    const reply = deferred<FilesResult<ChatPictureResponse>>()
    stored.push({ key, signal, reply })
    return reply.promise
  })
  return {
    reader: createPictureReads({ readFile, readChatPicture }),
    readFile,
    readChatPicture,
    requests,
    stored,
    paths: () => requests.map(({ path }) => path),
    answer: (index: number) => {
      const request = requests[index]
      request?.reply.resolve(pictureReply(request.path))
    },
  }
}

export function readSignal(): AbortSignal {
  return new AbortController().signal
}
