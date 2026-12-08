import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, test } from 'vitest'
import { ZipStopped } from '../../app/zip-writer'
import type { FileEntry } from '../../shared/generated/FileEntry'
import { createFilesClient } from '../api/files-client'
import type { FileTree } from '../model/tree-model'
import { downloadFolder, type FolderDownloadInput } from './folder-download'

const file = (path: string, displayPath?: string): FileEntry => ({
  path,
  name: path.split('/').pop() ?? path,
  kind: 'file',
  change: null,
  ...(displayPath ? { displayPath } : {}),
})

const folder = (path: string): FileEntry => ({
  ...file(path),
  kind: 'directory',
})

function tree(entries: FileEntry[], omittedEntryCount?: number): FileTree {
  return {
    revision: 1,
    entries: new Map(entries.map((entry) => [entry.path, entry])),
    ...(omittedEntryCount === undefined ? {} : { omittedEntryCount }),
  }
}

/** The answer of the download route to the read of one path. */
type Answer = (path: string, signal: AbortSignal) => Promise<Response>

/**
 * A download of `src/lib` over a fetch that serves the text of each file of
 * `bodies` from its download route, and refuses each other file with 413.
 * `answer` takes the place of that fetch.
 */
function download(
  entries: FileEntry[],
  bodies: Record<string, string>,
  options: Partial<Pick<FolderDownloadInput, 'limits' | 'signal'>> & {
    omitted?: number
    answer?: Answer
  } = {},
) {
  const client = createFilesClient({
    fetch: () => Promise.reject(new Error('Only downloads read.')),
    orgId: 'org-1',
    workspaceId: 'workspace-1',
  })
  const paths = new Map(
    entries.map((entry) => [client.downloadHref(entry.path), entry.path]),
  )
  const served: Answer = async (path) => {
    const body = bodies[path]
    return body === undefined
      ? new Response(null, { status: 413 })
      : new Response(body)
  }
  const answer = options.answer ?? served
  const saved: { name: string; file: Blob }[] = []
  const result = downloadFolder({
    fetch: (input, init) => {
      const path = paths.get(input)
      const signal = init?.signal
      if (path === undefined || !signal) throw new Error(`No read: ${input}`)
      return answer(path, signal)
    },
    client,
    tree: tree(entries, options.omitted),
    path: 'src/lib',
    save: (blob, name) => saved.push({ name, file: blob }),
    signal: options.signal ?? new AbortController().signal,
    limits: options.limits,
  })
  return { result, saved }
}

/** The entries of a saved zip, in their order, with their text. */
async function zipped(file: Blob): Promise<[string, string][]> {
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
  return Object.entries(entries).map(([path, bytes]) => [
    path,
    strFromU8(bytes),
  ])
}

describe('downloadFolder', () => {
  test('zips the listed files and folders of the folder under its name in path order, and leaves out and counts a file whose label hides a secret value and a file that the route refuses', async () => {
    const { result, saved } = download(
      [
        file('src/lib/zeta.ts'),
        folder('src/lib/util'),
        file('src/lib/util/format.ts'),
        file('src/lib/large.bin'),
        file('src/lib/token-s3cr3t.txt', 'src/lib/token-[TOKEN].txt'),
        folder('src/lib/empty'),
        file('src/library/outside.ts'),
        file('src/app.ts'),
      ],
      {
        'src/lib/zeta.ts': 'export const zeta = 1\n',
        'src/lib/util/format.ts': 'export {}\n',
        'src/lib/token-s3cr3t.txt': 'hidden',
        'src/library/outside.ts': 'outside',
      },
      { omitted: 3 },
    )

    expect(await result).toEqual({
      state: 'saved',
      name: 'lib.zip',
      leftOut: 2,
      limited: true,
    })
    expect(saved.map((entry) => entry.name)).toEqual(['lib.zip'])
    expect(saved[0].file.type).toBe('application/zip')
    expect(await zipped(saved[0].file)).toEqual([
      ['lib/', ''],
      ['lib/empty/', ''],
      ['lib/util/', ''],
      ['lib/util/format.ts', 'export {}\n'],
      ['lib/zeta.ts', 'export const zeta = 1\n'],
    ])
  })

  test.each([
    ['the route refuses every file', 413, 413],
    ['the route fails for one file', 200, 503],
    ['the network fails for one file', 200, 'network'],
  ] as const)(
    'fails and saves nothing when %s',
    async (_case, first, second) => {
      const status = { 'src/lib/a.ts': first, 'src/lib/b.ts': second }
      const { result, saved } = download(
        [file('src/lib/a.ts'), file('src/lib/b.ts')],
        {},
        {
          answer: async (path) => {
            const answer = status[path as keyof typeof status]
            if (answer === 'network') throw new TypeError('Failed to fetch')
            return new Response('text', { status: answer })
          },
        },
      )

      expect({ result: await result, saved }).toEqual({
        result: { state: 'failed', name: 'lib.zip' },
        saved: [],
      })
    },
  )

  test('keeps the order of the paths when reads answer out of order, with at most four reads at a time', async () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f']
    const held: { path: string; release: () => void }[] = []
    let running = 0
    let most = 0
    const { result, saved } = download(
      names.map((name) => file(`src/lib/${name}.ts`)),
      {},
      {
        answer: (path) => {
          running += 1
          most = Math.max(most, running)
          return new Promise((resolve) => {
            held.push({
              path,
              release: () => {
                running -= 1
                resolve(new Response(path))
              },
            })
          })
        },
      },
    )
    // Answers the newest held read first, until no read waits.
    while (saved.length === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      held.pop()?.release()
    }

    expect(await result).toEqual({
      state: 'saved',
      name: 'lib.zip',
      leftOut: 0,
      limited: false,
    })
    expect({ most, zip: await zipped(saved[0].file) }).toEqual({
      most: 4,
      zip: [
        ['lib/', ''],
        ...names.map((name) => [`lib/${name}.ts`, `src/lib/${name}.ts`]),
      ],
    })
  })

  test('stops each running read, throws ZipStopped, and saves nothing when its signal stops during a read', async () => {
    const stop = new AbortController()
    const reads: AbortSignal[] = []
    const { result, saved } = download(
      [file('src/lib/a.ts'), file('src/lib/b.ts')],
      {},
      {
        signal: stop.signal,
        answer: (_path, signal) => {
          reads.push(signal)
          return new Promise((_resolve, reject) =>
            signal.addEventListener('abort', () => reject(signal.reason)),
          )
        },
      },
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
    const started = reads.length
    stop.abort()

    await expect(result).rejects.toBeInstanceOf(ZipStopped)
    expect({
      started,
      aborted: reads.map((signal) => signal.aborted),
      saved,
    }).toEqual({ started: 2, aborted: [true, true], saved: [] })
  })

  test('says that the folder is too large and saves nothing when the zip passes its size limit', async () => {
    const { result, saved } = download(
      [file('src/lib/a.txt')],
      { 'src/lib/a.txt': 'a'.repeat(4_096) },
      { limits: { maxBytes: 64 } },
    )

    expect({ result: await result, saved }).toEqual({
      result: { state: 'too-large', name: 'lib.zip' },
      saved: [],
    })
  })

  test('throws ZipStopped and saves nothing when its signal stops', async () => {
    const stop = new AbortController()
    stop.abort()
    const { result, saved } = download(
      [file('src/lib/a.ts')],
      { 'src/lib/a.ts': 'a' },
      { signal: stop.signal },
    )

    await expect(result).rejects.toBeInstanceOf(ZipStopped)
    expect(saved).toEqual([])
  })
})
