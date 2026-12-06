import { randomUUID } from 'node:crypto'
import { open, rename, unlink } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

import { DESKTOP_ORIGIN } from '../../worker/security/desktop-contract.js'
import { isDownloadAddress } from './navigation.js'

export const DOWNLOAD_FAILURE_MESSAGE = "The download didn't finish. Try again."

export interface SaveDialogOptions {
  defaultPath: string
}

export interface SaveDialogResult {
  canceled: boolean
  filePath?: string
}

export interface DownloadFile {
  write(chunk: Uint8Array): Promise<void>
  close(): Promise<void>
}

export interface DownloadFileSystem {
  open(path: string): Promise<DownloadFile>
  rename(from: string, to: string): Promise<void>
  unlink(path: string): Promise<void>
}

export interface DownloadProgressTask {
  update(value: number | undefined): void
  finish(): void
}

export interface DownloadProgress {
  start(): DownloadProgressTask
}

export interface FileDownloadDependencies {
  appOrigin: string
  fetch(request: Request): Promise<Response>
  saveDialog(options: SaveDialogOptions): Promise<SaveDialogResult>
  files: DownloadFileSystem
  progress: DownloadProgress
  message(text: string): Promise<unknown> | unknown
  temporaryPath?(chosenPath: string): string
}

interface ProgressView {
  set(value: number, mode: 'normal' | 'indeterminate'): void
  clear(): void
}

/** The Dock shows the latest active download and clears only after all finish. */
export function createDownloadProgress(view: ProgressView): DownloadProgress {
  const active = new Map<symbol, number | undefined>()
  let latest: symbol | undefined

  const render = () => {
    if (active.size === 0) {
      view.clear()
      return
    }
    const value = latest === undefined ? undefined : active.get(latest)
    if (value === undefined) view.set(0, 'indeterminate')
    else view.set(value, 'normal')
  }

  return {
    start() {
      const id = Symbol('download')
      active.set(id, undefined)
      latest = id
      render()
      let finished = false
      return {
        update(value) {
          if (finished || !active.has(id)) return
          active.set(id, value)
          render()
        },
        finish() {
          if (finished) return
          finished = true
          active.delete(id)
          if (latest === id) latest = active.keys().next().value
          render()
        },
      }
    },
  }
}

/** The main process writes each response chunk before reading the next one. */
export async function downloadFile(
  address: string,
  dependencies: FileDownloadDependencies,
): Promise<void> {
  const source = new URL(address)
  if (!isDownloadAddress(source, dependencies.appOrigin))
    throw new Error('Invalid download address')
  const path = source.searchParams.get('path')
  if (path === null) throw new Error('Download path is missing')

  const controller = new AbortController()
  let selection: SaveDialogResult
  try {
    selection = await dependencies.saveDialog({
      defaultPath: downloadFileName(path),
    })
  } catch {
    await Promise.resolve(dependencies.message(DOWNLOAD_FAILURE_MESSAGE)).catch(
      () => undefined,
    )
    return
  }
  if (selection.canceled || !selection.filePath) {
    controller.abort()
    return
  }

  const temporary = (() => {
    try {
      return (
        dependencies.temporaryPath?.(selection.filePath) ??
        temporaryPath(selection.filePath)
      )
    } catch {
      return undefined
    }
  })()
  if (temporary === undefined) {
    await Promise.resolve(dependencies.message(DOWNLOAD_FAILURE_MESSAGE)).catch(
      () => undefined,
    )
    return
  }
  const progress = dependencies.progress.start()
  let temporaryCreated = false
  let renamed = false
  let file: DownloadFile | undefined
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  let fileClosed = false
  const fail = async () => {
    if (reader) await reader.cancel().catch(() => undefined)
    if (file && !fileClosed) await file.close().catch(() => undefined)
    if (temporaryCreated && !renamed)
      await dependencies.files.unlink(temporary).catch(() => undefined)
    progress.finish()
    await Promise.resolve(dependencies.message(DOWNLOAD_FAILURE_MESSAGE)).catch(
      () => undefined,
    )
  }
  try {
    const response = await dependencies.fetch(
      new Request(source, {
        headers: { Origin: DESKTOP_ORIGIN },
        credentials: 'include',
        redirect: 'error',
        signal: controller.signal,
      }),
    )
    if (!response.ok) throw new Error('Download failed')
    const expected = contentLength(response.headers.get('Content-Length'))
    progress.update(expected === undefined ? undefined : 0)
    file = await dependencies.files.open(temporary)
    temporaryCreated = true
    let received = 0
    if (response.body) {
      reader = response.body.getReader()
      while (true) {
        const part = await reader.read()
        if (part.done) break
        if (!part.value) throw new Error('Download body is invalid')
        if (part.value.byteLength > Number.MAX_SAFE_INTEGER - received)
          throw new Error('Download is too large')
        received += part.value.byteLength
        await file.write(part.value)
        if (expected !== undefined) {
          if (received > expected) throw new Error('Download is too long')
          progress.update(received / expected)
        } else progress.update(undefined)
      }
    }
    if (expected !== undefined && received !== expected)
      throw new Error('Download is incomplete')
    await file.close()
    fileClosed = true
    await dependencies.files.rename(temporary, selection.filePath)
    renamed = true
    progress.finish()
  } catch {
    await fail()
  } finally {
    reader?.releaseLock()
  }
}

export function downloadFileName(path: string): string {
  const candidate = path.split(/[\\/]/).at(-1) ?? ''
  const safe = Array.from(candidate)
    .map((character) => {
      const code = character.codePointAt(0) ?? 0
      return code < 32 ||
        code === 127 ||
        character === '/' ||
        character === '\\'
        ? '_'
        : character
    })
    .join('')
    .trim()
  return safe && safe !== '.' && safe !== '..' ? safe : 'download'
}

function temporaryPath(chosenPath: string): string {
  return join(
    dirname(chosenPath),
    `.${basename(chosenPath)}.${randomUUID()}.download`,
  )
}

function contentLength(value: string | null): number | undefined {
  if (value === null) return undefined
  if (!/^\d+$/.test(value)) throw new Error('Invalid content length')
  const length = Number(value)
  if (!Number.isSafeInteger(length)) throw new Error('Invalid content length')
  return length
}

export function nodeDownloadFileSystem(): DownloadFileSystem {
  return {
    async open(path) {
      const handle = await open(path, 'wx', 0o600)
      return {
        async write(chunk) {
          let remaining = chunk
          while (remaining.byteLength > 0) {
            const result = await handle.write(remaining)
            if (result.bytesWritten <= 0) throw new Error('File write failed')
            remaining = remaining.subarray(result.bytesWritten)
          }
        },
        close: () => handle.close(),
      }
    },
    rename,
    unlink,
  }
}
