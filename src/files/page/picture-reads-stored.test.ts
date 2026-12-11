import { expect, it } from 'vitest'
import {
  controlledPictures,
  pictureReply,
  readSignal,
  storedReply,
} from './picture-reads.test-support'

const shot = {
  kind: 'answer',
  messageId: 'm-1',
  address: 'shots/a.webp',
} as const

it('reads a stored picture as an address of the type of its name, and keeps it', async () => {
  const { reader, stored, readChatPicture } = controlledPictures()
  const first = reader.readStored(shot, 'shots/a.webp', readSignal())
  stored[0]?.reply.resolve(storedReply())
  const again = await reader.readStored(shot, 'shots/a.webp', readSignal())
  expect({
    first: await first,
    again,
    keys: stored.map(({ key }) => key),
    reads: readChatPicture.mock.calls.length,
  }).toEqual({
    first: { status: 'picture', address: 'data:image/webp;base64,AA==' },
    again: { status: 'picture', address: 'data:image/webp;base64,AA==' },
    keys: [shot],
    reads: 1,
  })
})

it('reads a stored picture again after a missing or a failed read', async () => {
  const { reader, stored } = controlledPictures()
  const results = []
  for (const reply of [
    { ok: false, error: { kind: 'not-found' } },
    { ok: false, error: { kind: 'failed', status: 503, code: null } },
    storedReply(),
  ] as const) {
    const read = reader.readStored(shot, 'shots/a.webp', readSignal())
    stored.at(-1)?.reply.resolve(reply)
    results.push(await read)
  }
  expect({ results, reads: stored.length }).toEqual({
    results: [
      { status: 'missing' },
      { status: 'failed' },
      { status: 'picture', address: 'data:image/webp;base64,AA==' },
    ],
    reads: 3,
  })
})

it('reads no stored picture for a name that is not a picture file', async () => {
  const { reader, stored } = controlledPictures()
  const read = await reader.readStored(shot, 'notes.txt', readSignal())
  expect({ read, reads: stored.length }).toEqual({
    read: { status: 'failed' },
    reads: 0,
  })
})

it('runs stored and live reads under one limit of two, in queue order', async () => {
  const { reader, stored, requests, paths } = controlledPictures()
  const live = reader.read('one.png', readSignal())
  const kept = reader.readStored(shot, 'shots/a.webp', readSignal())
  const next = reader.read('two.png', readSignal())
  const before = { live: paths(), stored: stored.length }
  stored[0]?.reply.resolve(storedReply())
  await kept
  const after = { live: paths(), stored: stored.length }
  requests[0]?.reply.resolve(pictureReply('one.png'))
  requests[1]?.reply.resolve(pictureReply('two.png'))
  await Promise.all([live, next])
  expect({ before, after }).toEqual({
    before: { live: ['one.png'], stored: 1 },
    after: { live: ['one.png', 'two.png'], stored: 1 },
  })
})
