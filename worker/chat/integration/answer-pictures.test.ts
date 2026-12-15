import { afterEach, beforeAll, expect, it, vi } from 'vitest'

import {
  chatPicturePath,
  type ChatPictureKey,
} from '../../../src/shared/chat-pictures'
import { FILE_READ_MAX_BYTES } from '../../../src/shared/files'
import type { RunnerEvent } from '../../../src/shared/generated/RunnerEvent'
import { agentKey } from '../../../src/shared/transcript/item-keys'
import { workspaceRepositoryFolder } from '../../lifecycle/repository-location-data'
import { orgEnvironmentContext } from '../../lifecycle/settings-data'
import { recordRunningEnvironment } from '../../lifecycle/start-environment'
import { secretFixture } from '../../secrets/requests.test-support'
import { encrypt } from '../../security/crypto'
import { PNG_BYTES } from '../picture.test-support'
import { record, string } from '../inputs'
import { outerWorkerBundle } from './outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_REPOSITORY,
  OUTER_WORKSPACE,
} from './outer-seed.test-support'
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

/** The reply of the read route for a stored PNG picture. */
const STORED = {
  status: 200,
  body: { mediaType: 'image/png', content: 'iVBORw==' },
}

/** The reply of the read route for a key that has no stored picture. */
const NOT_STORED = {
  status: 404,
  body: {
    error: { code: 'not_found', message: 'The picture is not available.' },
  },
}

/**
 * The runner and the read route of the copies of the agent pictures of a
 * fixture: the end of an agent message of the first turn, the file reads
 * that the runner gets, a reply to a read, and a read of a stored picture.
 */
function pictureCopies(active: ReviewWorkspaceFixture) {
  const { runner } = active
  const received = () => runner.received.map((message) => record(message))
  const reads = () =>
    received().filter((message) => message.type === 'file.read')
  return {
    /**
     * Sends the end of an agent message, waits for its confirm, and gives
     * the place of the confirm among the received messages.
     */
    end: async (messageId: string, text: string) => {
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
    },
    /**
     * Waits for the file read with this number, and gives it with its place
     * among the received messages.
     */
    readNumber: async (count: number) => {
      await vi.waitFor(() => expect(reads()).toHaveLength(count), within)
      const read = reads()[count - 1]
      return { read, at: received().indexOf(read) }
    },
    /** Replies to a file read with the bytes of a PNG file. */
    reply: (read: Record<string, unknown>) => {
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
    },
    /** The status and the body of the read route for a picture. */
    picture: async (key: ChatPictureKey) => {
      const response = await active.request(
        chatPicturePath(OUTER_ORG, OUTER_WORKSPACE, key),
      )
      return { status: response.status, body: await response.json() }
    },
  }
}

it(
  'copies the pictures of each saved agent message through the runner, after the confirm',
  { timeout: 60_000 },
  async () => {
    const active = (fixture = await reviewWorkspaceFixture(bundle))
    const { end, readNumber, reply, picture } = pictureCopies(active)
    const root = await workspaceRepositoryFolder(active.env.DB, {
      id: OUTER_WORKSPACE,
      repositoryId: OUTER_REPOSITORY,
    })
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
    reply(first.read)
    // The copies run one at a time, so the next read comes after the store.
    const second = await readNumber(2)
    expect(second.read).toMatchObject({ path: '.context/after.png' })
    const line = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'work-line'),
    } as const
    expect(await picture({ ...line, address: '.context/before.png' })).toEqual(
      STORED,
    )
    reply(second.read)
    await end('last', '![Last](.context/last.png)')
    const third = await readNumber(3)
    expect(third.read).toMatchObject({ path: '.context/last.png' })
    const answer = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'answer'),
      address: after,
    } as const
    expect(await picture(answer)).toEqual(STORED)
    reply(third.read)
    // The last copy ends before the test, so no read waits at its end.
    const last = {
      kind: 'answer',
      messageId: agentKey('first-turn', 'last'),
    } as const
    await vi.waitFor(
      async () =>
        expect(
          await picture({ ...last, address: '.context/last.png' }),
        ).toEqual(STORED),
      within,
    )
  },
)

it(
  'stores no picture of a file whose path holds a secret value of the start or a value that a run with secrets used',
  { timeout: 60_000 },
  async () => {
    const active = (fixture = await secretFixture(bundle))
    const { end, readNumber, reply, picture } = pictureCopies(active)
    // A cold start captured this secret value, so the cloud computer holds it.
    await recordRunningEnvironment(
      active.env.DB,
      OUTER_WORKSPACE,
      await encrypt(
        JSON.stringify({
          START_TOKEN: { value: 'start-captured-value', secret: true },
        }),
        orgEnvironmentContext(OUTER_ORG),
        active.env.BOAT_KEY_ENCRYPTION_KEY,
      ),
      'cold',
    )
    // Each agent may use this secret, so the run is allowed at once, and the
    // Worker records its value as used.
    await active.seed('RUN_TOKEN', 'used-run-value', true)
    const run = await active.run({ names: ['RUN_TOKEN'], command: 'deploy' })
    expect(await run.json()).toMatchObject({ status: 'allowed' })

    // An escaped first letter keeps each value out of the text filter, so
    // the saved message keeps the address of its file.
    const start = 'shots/%73tart-captured-value.png'
    const used = 'shots/%75sed-run-value.png'
    const control = 'shots/kept.png'
    await end(
      'answer',
      `![Start](${start}) ![Used](${used}) ![Kept](${control})`,
    )
    const paths = [
      'shots/start-captured-value.png',
      'shots/used-run-value.png',
      'shots/kept.png',
    ]
    for (const [index, path] of paths.entries()) {
      const { read } = await readNumber(index + 1)
      expect(read).toMatchObject({ path })
      reply(read)
    }
    const key = (address: string) =>
      ({
        kind: 'answer',
        messageId: agentKey('first-turn', 'answer'),
        address,
      }) as const
    // The copy reads the files in turn, so the stored control shows that the
    // copy is done with the other files.
    await vi.waitFor(
      async () => expect(await picture(key(control))).toEqual(STORED),
      within,
    )
    expect({
      start: await picture(key(start)),
      used: await picture(key(used)),
    }).toEqual({ start: NOT_STORED, used: NOT_STORED })
  },
)
