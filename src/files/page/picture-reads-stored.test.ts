import { expect, it } from 'vitest'
import {
  controlledPictures,
  pictureReply,
  readSignal,
  storedReply,
} from './picture-reads.test-support'

const shot = {
  kind: 'answer',
  messageId: 'agent:turn-1:m-1',
  address: 'shots/a.webp',
} as const

const flow = { kind: 'attachment', fileId: 'file-1' } as const

it('reads a stored picture as an address of the type of its reply, with whether it is a drawing, and keeps it', async () => {
  const { reader, stored, readChatPicture } = controlledPictures()
  const first = reader.readStored(shot, readSignal())
  const drawing = reader.readStored(flow, readSignal())
  stored[0]?.reply.resolve(storedReply('image/png'))
  stored[1]?.reply.resolve(storedReply('image/svg+xml'))
  const again = await reader.readStored(shot, readSignal())
  const png = 'data:image/png;base64,AA=='
  expect({
    first: await first,
    drawing: await drawing,
    again,
    keys: stored.map(({ key }) => key),
    reads: readChatPicture.mock.calls.length,
  }).toEqual({
    // The address of the image names a WebP file, but the reply gives the
    // format that the Worker stored.
    first: { status: 'picture', address: png, drawing: false },
    drawing: {
      status: 'picture',
      address: 'data:image/svg+xml;base64,AA==',
      drawing: true,
    },
    again: { status: 'picture', address: png, drawing: false },
    keys: [shot, flow],
    reads: 2,
  })
})

it('fails the read of a stored picture whose reply names no picture format', async () => {
  const { reader, stored } = controlledPictures()
  const read = reader.readStored(shot, readSignal())
  stored[0]?.reply.resolve(storedReply('text/html'))
  expect(await read).toEqual({ status: 'failed' })
})

it('reads a stored picture again after a missing or a failed read', async () => {
  const { reader, stored } = controlledPictures()
  const results = []
  for (const reply of [
    { ok: false, error: { kind: 'not-found' } },
    { ok: false, error: { kind: 'failed', status: 503, code: null } },
    storedReply(),
  ] as const) {
    const read = reader.readStored(shot, readSignal())
    stored.at(-1)?.reply.resolve(reply)
    results.push(await read)
  }
  expect({ results, reads: stored.length }).toEqual({
    results: [
      { status: 'missing' },
      { status: 'failed' },
      {
        status: 'picture',
        address: 'data:image/png;base64,AA==',
        drawing: false,
      },
    ],
    reads: 3,
  })
})

it('runs stored and live reads under one limit of two, in queue order', async () => {
  const { reader, stored, requests, paths } = controlledPictures()
  const live = reader.read('one.png', readSignal())
  const kept = reader.readStored(shot, readSignal())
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

it('forgets each kept picture at its close, and ends each read that runs or waits with a failure', async () => {
  const { reader, stored, requests } = controlledPictures()
  const first = reader.readStored(shot, readSignal())
  stored[0]?.reply.resolve(storedReply())
  await first
  reader.close()
  const again = reader.readStored(shot, readSignal())
  const live = reader.read('one.png', readSignal())
  const waiting = reader.readStored(flow, readSignal())
  reader.close()
  // A read that the close did not end still waits, so the test reads what
  // each promise holds now and waits for none.
  const now = (read: Promise<unknown>) =>
    Promise.race([read, Promise.resolve('waiting')])
  expect({
    results: [await now(again), await now(live), await now(waiting)],
    keys: stored.map(({ key }) => key),
    aborted: [stored[1]?.signal?.aborted, requests[0]?.signal?.aborted],
  }).toEqual({
    results: [{ status: 'failed' }, { status: 'failed' }, { status: 'failed' }],
    // The kept picture reads again. The read that waited never starts.
    keys: [shot, shot],
    aborted: [true, true],
  })
})
