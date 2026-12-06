import { expect, it, vi } from 'vitest'

import { DESKTOP_ORIGIN } from '../../worker/security/desktop-contract.js'
import {
  DOWNLOAD_FAILURE_MESSAGE,
  type DownloadFileSystem,
  type FileDownloadDependencies,
  createDownloadProgress,
  downloadFile,
  downloadFileName,
} from './file-download.js'

const appOrigin = 'https://app.conductive.test'
const address = (path: string) =>
  `${appOrigin}/api/orgs/org/workspaces/workspace/files/download?${new URLSearchParams({ path })}`

function fixture(response: Response, filePath = '/chosen/file.bin') {
  const writes: Uint8Array[] = []
  const opened: string[] = []
  const renamed: [string, string][] = []
  const removed: string[] = []
  const closed: string[] = []
  const file = {
    write: vi.fn(async (chunk: Uint8Array) => {
      writes.push(new Uint8Array(chunk))
    }),
    close: vi.fn(async () => {
      closed.push(filePath)
    }),
  }
  const files: DownloadFileSystem = {
    open: vi.fn(async (path: string) => {
      opened.push(path)
      return file
    }),
    rename: vi.fn(async (from: string, to: string) => {
      renamed.push([from, to])
    }),
    unlink: vi.fn(async (path: string) => {
      removed.push(path)
    }),
  }
  const updates: (number | undefined)[] = []
  let finished = 0
  const progress = {
    start: vi.fn(() => ({
      update: (value: number | undefined) => updates.push(value),
      finish: () => {
        finished += 1
      },
    })),
  }
  const fetch = vi.fn<FileDownloadDependencies['fetch']>(async () => response)
  const saveDialog = vi.fn<FileDownloadDependencies['saveDialog']>(
    async () => ({
      canceled: false,
      filePath,
    }),
  )
  const message = vi.fn<FileDownloadDependencies['message']>(async () => {})
  const dependencies: FileDownloadDependencies = {
    appOrigin,
    fetch,
    saveDialog,
    files,
    progress,
    message,
    temporaryPath: (chosen) => `${chosen}.download`,
  }
  return {
    dependencies,
    fetch,
    saveDialog,
    files,
    message,
    writes,
    opened,
    renamed,
    removed,
    closed,
    updates,
    get finished() {
      return finished
    },
    file,
  }
}

function response(chunks: Uint8Array[], headers: Record<string, string> = {}) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk)
      controller.close()
    },
  })
  return new Response(body, { headers })
}

it('streams a successful response to a temporary file and renames it', async () => {
  const bytes = [new Uint8Array([1, 2]), new Uint8Array([3, 4])]
  const test = fixture(response(bytes, { 'Content-Length': '4' }))
  await downloadFile(address('reports/large.bin'), test.dependencies)

  expect(test.saveDialog).toHaveBeenCalledWith({ defaultPath: 'large.bin' })
  expect(test.fetch).toHaveBeenCalledOnce()
  const request = test.fetch.mock.calls[0][0]
  expect(request.headers.get('Origin')).toBe(DESKTOP_ORIGIN)
  expect(request.credentials).toBe('include')
  expect(request.redirect).toBe('error')
  expect(test.writes).toEqual(bytes)
  expect(test.opened).toEqual(['/chosen/file.bin.download'])
  expect(test.renamed).toEqual([
    ['/chosen/file.bin.download', '/chosen/file.bin'],
  ])
  expect(test.removed).toEqual([])
  expect(test.closed).toEqual(['/chosen/file.bin'])
  expect(test.updates).toEqual([0, 0.5, 1])
  expect(test.finished).toBe(1)
  expect(test.message).not.toHaveBeenCalled()
})

it('cancels without fetching or creating a file when the dialog is canceled', async () => {
  const test = fixture(response([new Uint8Array([1])]))
  test.saveDialog.mockResolvedValue({ canceled: true })
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.fetch).not.toHaveBeenCalled()
  expect(test.files.open).not.toHaveBeenCalled()
  expect(test.files.rename).not.toHaveBeenCalled()
  expect(test.files.unlink).not.toHaveBeenCalled()
  expect(test.dependencies.progress.start).not.toHaveBeenCalled()
  expect(test.message).not.toHaveBeenCalled()
})

it('reports a non-success response without creating a temporary file', async () => {
  const test = fixture(new Response(null, { status: 503 }))
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.files.open).not.toHaveBeenCalled()
  expect(test.files.rename).not.toHaveBeenCalled()
  expect(test.files.unlink).not.toHaveBeenCalled()
  expect(test.finished).toBe(1)
  expect(test.message).toHaveBeenCalledExactlyOnceWith(DOWNLOAD_FAILURE_MESSAGE)
})

it('reports a network failure without creating a temporary file', async () => {
  const test = fixture(new Response(null, { status: 200 }))
  test.fetch.mockRejectedValue(new Error('offline'))
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.files.open).not.toHaveBeenCalled()
  expect(test.files.rename).not.toHaveBeenCalled()
  expect(test.files.unlink).not.toHaveBeenCalled()
  expect(test.finished).toBe(1)
  expect(test.message).toHaveBeenCalledExactlyOnceWith(DOWNLOAD_FAILURE_MESSAGE)
})

it('removes a partial file when the response is shorter than Content-Length', async () => {
  const test = fixture(
    response([new Uint8Array([1, 2])], { 'Content-Length': '3' }),
  )
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.renamed).toEqual([])
  expect(test.removed).toEqual(['/chosen/file.bin.download'])
  expect(test.finished).toBe(1)
  expect(test.message).toHaveBeenCalledExactlyOnceWith(DOWNLOAD_FAILURE_MESSAGE)
})

it('removes a partial file when writing a response chunk fails', async () => {
  const test = fixture(response([new Uint8Array([1, 2])]))
  test.file.write.mockRejectedValue(new Error('disk full'))
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.renamed).toEqual([])
  expect(test.removed).toEqual(['/chosen/file.bin.download'])
  expect(test.file.close).toHaveBeenCalledOnce()
  expect(test.message).toHaveBeenCalledExactlyOnceWith(DOWNLOAD_FAILURE_MESSAGE)
})

it('uses an indeterminate progress state when the response has no length', async () => {
  const test = fixture(response([new Uint8Array([1]), new Uint8Array([2])]))
  await downloadFile(address('file.bin'), test.dependencies)

  expect(test.updates).toEqual([undefined, undefined, undefined])
  expect(test.finished).toBe(1)
})

it('keeps path segments out of the default file name', () => {
  expect(downloadFileName('../reports/file.txt')).toBe('file.txt')
  expect(downloadFileName('../reports/..')).toBe('download')
  expect(downloadFileName('/tmp/secret.txt')).toBe('secret.txt')
  expect(downloadFileName('')).toBe('download')
})

it('keeps progress state for parallel downloads until the last one finishes', () => {
  const set = vi.fn()
  const clear = vi.fn()
  const progress = createDownloadProgress({
    set,
    clear,
  })
  const first = progress.start()
  const second = progress.start()
  first.update(0.25)
  first.finish()
  expect(clear).not.toHaveBeenCalled()
  second.update(undefined)
  second.finish()
  expect(clear).toHaveBeenCalledOnce()
  expect(set).not.toHaveBeenCalledWith(0.25, 'normal')
  expect(set).toHaveBeenLastCalledWith(0, 'indeterminate')
})
