import { expect, it, vi } from 'vitest'
import type { FileResponse } from '../../shared/generated/FileResponse'
import type { FilesResult } from '../api/files-errors'
import { createPictureReads } from './picture-reads'
import {
  controlledPictures,
  noStoredRead,
  pictureReply,
  readSignal,
} from './picture-reads.test-support'

it('runs at most two reads and starts waiting paths in order', async () => {
  const { reader, paths, answer } = controlledPictures()
  const first = reader.read('first.png', readSignal())
  const second = reader.read('second.png', readSignal())
  const third = reader.read('third.png', readSignal())
  const fourth = reader.read('fourth.png', readSignal())
  expect(paths()).toEqual(['first.png', 'second.png'])

  answer(1)
  await second
  expect(paths()).toEqual(['first.png', 'second.png', 'third.png'])
  answer(2)
  await third
  expect(paths()).toEqual([
    'first.png',
    'second.png',
    'third.png',
    'fourth.png',
  ])
  answer(0)
  answer(3)
  expect(await Promise.all([first, second, third, fourth])).toEqual(
    Array.from({ length: 4 }, () => ({
      status: 'picture',
      address: 'data:image/png;base64,AA==',
    })),
  )
})

it('shares an in-flight read and keeps one result for each path', async () => {
  const { reader, readFile, answer } = controlledPictures()
  const first = reader.read('one.png', readSignal())
  const shared = reader.read('one.png', readSignal())
  expect(readFile).toHaveBeenCalledTimes(1)
  answer(0)
  const expected = { status: 'picture', address: 'data:image/png;base64,AA==' }
  expect(await first).toEqual(expected)
  expect(await shared).toEqual(expected)
  expect(await reader.read('one.png', readSignal())).toEqual(expected)
  expect(readFile).toHaveBeenCalledTimes(1)

  const other = reader.read('two.jpg', readSignal())
  answer(1)
  expect(await other).toEqual({
    status: 'picture',
    address: 'data:image/jpeg;base64,AA==',
  })
  expect(readFile).toHaveBeenCalledTimes(2)
})

const failures: { name: string; result: FilesResult<FileResponse> }[] = [
  {
    name: 'a failed file read',
    result: {
      ok: false,
      error: { kind: 'failed', status: 503, code: 'file_unavailable' },
    },
  },
  {
    name: 'a file over the read limit',
    result: {
      ok: false,
      error: { kind: 'too-large', sizeBytes: 5_242_881, limitBytes: 5_242_880 },
    },
  },
  {
    name: 'an empty picture file',
    result: {
      ok: true,
      value: {
        path: 'empty.png',
        mediaType: 'image/png',
        sizeBytes: 0,
        encoding: 'base64',
        content: '',
      },
    },
  },
]

it.each(failures)('keeps a failure for $name', async ({ result }) => {
  const readFile = vi.fn().mockResolvedValue(result)
  const reader = createPictureReads({ readFile, readChatPicture: noStoredRead })
  expect(await reader.read('shot.png', readSignal())).toEqual({
    status: 'failed',
  })
  expect(await reader.read('shot.png', readSignal())).toEqual({
    status: 'failed',
  })
  expect(readFile).toHaveBeenCalledTimes(1)
})

it('maps a thrown read error to a kept failure and releases the queue', async () => {
  const readFile = vi
    .fn()
    .mockImplementationOnce(() => {
      throw new Error('Read failed')
    })
    .mockRejectedValueOnce(new TypeError('Connection lost'))
    .mockResolvedValue(pictureReply('third.png'))
  const reader = createPictureReads({ readFile, readChatPicture: noStoredRead })
  const reads = ['first.png', 'second.png', 'third.png'].map((path) =>
    reader.read(path, readSignal()),
  )
  expect(await Promise.all(reads)).toEqual([
    { status: 'failed' },
    { status: 'failed' },
    { status: 'picture', address: 'data:image/png;base64,AA==' },
  ])
  expect(await reader.read('second.png', readSignal())).toEqual({
    status: 'failed',
  })
  expect(readFile).toHaveBeenCalledTimes(3)
})

it('reads an SVG drawing that the read gives as text, as an SVG address', async () => {
  const { reader, requests, paths } = controlledPictures()
  const read = reader.read('docs/flow.svg', readSignal())
  requests[0]?.reply.resolve({
    ok: true,
    value: {
      path: 'docs/flow.svg',
      encoding: 'utf-8',
      mediaType: 'image/svg+xml',
      sizeBytes: 6,
      content: '<svg/>',
    },
  })
  expect({ paths: paths(), result: await read }).toEqual({
    paths: ['docs/flow.svg'],
    result: {
      status: 'picture',
      address: 'data:image/svg+xml;base64,PHN2Zy8+',
    },
  })
})

it('fails a non-picture path without reading the file', async () => {
  const { reader, readFile } = controlledPictures()
  expect(await reader.read('notes.pdf', readSignal())).toEqual({
    status: 'failed',
  })
  expect(readFile).toHaveBeenCalledTimes(0)
})

it('keeps one result for each path and message, so a newer answer reads again', async () => {
  const { reader, paths, answer } = controlledPictures()
  const older = reader.read('shot.png', readSignal(), 'answer-1')
  answer(0)
  await older
  expect(await reader.read('shot.png', readSignal(), 'answer-1')).toEqual(
    await older,
  )
  expect(paths()).toEqual(['shot.png'])

  const newer = reader.read('shot.png', readSignal(), 'answer-2')
  expect(paths()).toEqual(['shot.png', 'shot.png'])
  answer(1)
  expect(await newer).toEqual({
    status: 'picture',
    address: 'data:image/png;base64,AA==',
  })
})
