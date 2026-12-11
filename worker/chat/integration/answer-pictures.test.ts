import { afterEach, beforeAll, expect, it, vi } from 'vitest'

import {
  chatPicturePath,
  type ChatPictureKey,
} from '../../../src/shared/chat-pictures'
import { FILE_READ_MAX_BYTES } from '../../../src/shared/files'
import type { RunnerEvent } from '../../../src/shared/generated/RunnerEvent'
import { agentKey } from '../../../src/shared/transcript/item-keys'
import { workspaceRepositoryFolder } from '../../lifecycle/repository-location-data'
import { PNG_BYTES } from '../picture.test-support'
import { record, string } from '../inputs'
import { outerWorkerBundle } from './outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_REPOSITORY,
  OUTER_WORKSPACE,
} from './outer-seed.test-support'
import type { OuterFakeRunner } from './runner-socket.test-support'
import {
  reviewWorkspaceFixture,
  type ReviewWorkspaceFixture,
} from './workspace-review.test-support'

let bundle: string
let fixture: ReviewWorkspaceFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle(
    'worker/chat/integration/workspace-review-entry.test-support.ts',
  )
})
afterEach(async () => {
  await fixture?.dispose()
  fixture = undefined
})

/** A wait for a state of the runner, which fails after 10 seconds. */
const within = { timeout: 10_000, interval: 20 }

/** Replies to a file read with the bytes of a PNG file. */
function reply(runner: OuterFakeRunner, read: Record<string, unknown>) {
  runner.socket.send(
    JSON.stringify({
      type: 'file.read.result',
      requestId: string(read.requestId),
      result: {
        ok: true,
        file: {
          path: string(read.path),
          mediaType: 'image/png',
          sizeBytes: PNG_BYTES.byteLength,
          encoding: 'base64',
          content: 'iVBORw==',
        },
      },
    }),
  )
}

it(
  'copies the pictures of each saved agent message through the runner, after the confirm',
  { timeout: 60_000 },
  async () => {
    const active = (fixture = await reviewWorkspaceFixture(bundle))
    const { runner } = active
    const root = await workspaceRepositoryFolder(active.env.DB, {
      id: OUTER_WORKSPACE,
      repositoryId: OUTER_REPOSITORY,
    })
    const received = () => runner.received.map((message) => record(message))
    const reads = () =>
      received().filter((message) => message.type === 'file.read')
    /** Sends the end of an agent message, and waits for its confirm. */
    const end = async (messageId: string, text: string) => {
      const event: RunnerEvent = {
        type: 'assistant.completed',
        sessionId: 'first-session',
        turnId: 'first-turn',
        messageId,
        text,
        userMessageIds: ['first-message'],
      }
      const { eventNumber } = runner.emit(event)
      const confirmed = () =>
        received().findIndex(
          (message) =>
            message.type === 'confirm' &&
            message.throughEventNumber === eventNumber,
        )
      await vi.waitFor(() => expect(confirmed()).toBeGreaterThan(-1), within)
      return confirmed()
    }
    const readNumber = async (count: number) => {
      await vi.waitFor(() => expect(reads()).toHaveLength(count), within)
      const read = reads()[count - 1]
      return { read, at: received().indexOf(read) }
    }
    const picture = async (key: ChatPictureKey) => {
      const response = await active.request(
        chatPicturePath(OUTER_ORG, OUTER_WORKSPACE, key),
      )
      return { status: response.status, body: await response.json() }
    }
    const stored = {
      status: 200,
      body: { mediaType: 'image/png', content: 'iVBORw==' },
    }
    const after = `${root}/.context/after.png`

    const lineSaved = await end(
      'work-line',
      'Checking ![Before](.context/before.png)',
    )
    const first = await readNumber(1)
    expect(first.read).toMatchObject({
      path: '.context/before.png',
      maxBytes: FILE_READ_MAX_BYTES,
    })
    expect(first.at).toBeGreaterThan(lineSaved)
    // The chat events go on while the read waits.
    await end('answer', `Done ![After](${after})`)
    reply(runner, first.read)
    // The copies run one at a time, so the next read comes after the store.
    const second = await readNumber(2)
    expect(second.read).toMatchObject({ path: '.context/after.png' })
    const line = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'work-line'),
    } as const
    expect(await picture({ ...line, address: '.context/before.png' })).toEqual(
      stored,
    )
    reply(runner, second.read)
    await end('last', '![Last](.context/last.png)')
    const third = await readNumber(3)
    expect(third.read).toMatchObject({ path: '.context/last.png' })
    const answer = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'answer'),
      address: after,
    } as const
    expect(await picture(answer)).toEqual(stored)
    reply(runner, third.read)
    // The last copy ends before the test, so no read waits at its end.
    const last = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'last'),
    } as const
    await vi.waitFor(
      async () =>
        expect(
          await picture({ ...last, address: '.context/last.png' }),
        ).toEqual(stored),
      within,
    )
  },
)
