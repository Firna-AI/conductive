import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  answerPictureFixture,
  failedRead,
  fileOf,
  textOf,
} from './answer-picture.test-support'
import { PNG_BYTES } from './picture.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

const key = (address: string, messageId = 'agent-message-1') =>
  ({ kind: 'answer', messageId, address }) as const

/** The kinds of the warnings that the Worker logged. */
function warnings(): unknown[] {
  return vi
    .mocked(console.warn)
    .mock.calls.map(([warning]) =>
      typeof warning === 'object' && warning !== null && 'kind' in warning
        ? warning.kind
        : warning,
    )
}

it('stores the pictures of an answer by message and address, as the file read gives them', async () => {
  const fixture = await answerPictureFixture(harness)
  const { files } = fixture.runner
  const svg = '<svg xmlns="http://www.w3.org/2000/svg">é</svg>'
  files.set('.context/after.png', fileOf('.context/after.png', PNG_BYTES))
  files.set('shots/b.png', fileOf('shots/b.png', PNG_BYTES))
  files.set('docs/flow.svg', textOf('docs/flow.svg', svg))
  const absolute = `${fixture.root}/shots/b.png`
  fixture.end(
    `Done: ![After](.context/after.png)\n\n- ![B](${absolute})\n- ![Flow](docs/flow.svg)`,
  )
  await fixture.settled()
  expect(fixture.reads()).toEqual([
    { path: '.context/after.png', maxBytes: FILE_READ_MAX_BYTES },
    { path: 'shots/b.png', maxBytes: FILE_READ_MAX_BYTES },
    { path: 'docs/flow.svg', maxBytes: FILE_READ_MAX_BYTES },
  ])
  const png = { mediaType: 'image/png', bytes: PNG_BYTES }
  expect(await fixture.picture(key('.context/after.png'))).toEqual(png)
  expect(await fixture.picture(key(absolute))).toEqual(png)
  expect(await fixture.picture(key('docs/flow.svg'))).toEqual({
    mediaType: 'image/svg+xml',
    bytes: new TextEncoder().encode(svg),
  })
})

it('reads no file for an image that the chat shows as no picture', async () => {
  const fixture = await answerPictureFixture(harness)
  fixture.end(
    [
      '# ![Heading](shots/a.png)',
      '',
      '| Shot |',
      '| - |',
      '| ![Cell](shots/a.png) |',
      '',
      '[Link](shots/a.png) ![Web](https://example.com/a.png)',
      '![PDF](docs/flow.pdf) ![Up](../a.png) ![Other](/etc/a.png)',
    ].join('\n'),
  )
  await fixture.settled()
  expect(fixture.reads()).toEqual([])
  expect(await fixture.rows()).toEqual([])
})

it('stores nothing for a file that the read does not give, and goes on', async () => {
  const fixture = await answerPictureFixture(harness)
  const { files } = fixture.runner
  files.set('large.png', failedRead('file_too_large'))
  files.set('empty.png', fileOf('empty.png', new Uint8Array()))
  files.set('failed.png', failedRead('file_unavailable'))
  files.set('kept.png', fileOf('kept.png', PNG_BYTES))
  fixture.end(
    '![a](missing.png) ![b](large.png) ![c](empty.png) ![d](failed.png) ![e](kept.png)',
  )
  await fixture.settled()
  expect(fixture.reads().map(({ path }) => path)).toEqual([
    'missing.png',
    'large.png',
    'empty.png',
    'failed.png',
    'kept.png',
  ])
  expect((await fixture.rows()).map((row) => row.source)).toEqual(['kept.png'])
  // Only the failed read warns. A missing, too large, or empty file is no failure.
  expect(warnings()).toEqual(['answer_picture_copy_failed'])
})

it('reads no file while the cloud computer does not run', async () => {
  const fixture = await answerPictureFixture(harness)
  const end = async (name: string) => {
    fixture.end(`![${name}](${name}.png)`, name)
    await fixture.settled()
  }
  fixture.lifecycle.state = 'starting'
  await end('starting')
  fixture.lifecycle.state = 'stopped'
  await end('stopped')
  fixture.lifecycle.state = 'working'
  await fixture.archive(fixture.workspaceId, Date.now())
  await end('archived')
  expect(fixture.reads()).toEqual([])
  await harness.env.DB.prepare(
    "UPDATE workspaces SET archived_at = NULL, state = 'working' WHERE id = ?",
  )
    .bind(fixture.workspaceId)
    .run()
  fixture.runner.disconnect()
  await end('unconnected')
  expect(await fixture.rows()).toEqual([])
  expect(warnings()).toEqual([])
})

it('copies nothing for a message that the records of the Worker do not hold', async () => {
  const fixture = await answerPictureFixture(harness)
  const end = async (name: string, turnId = 'turn-1') => {
    fixture.end(`![${name}](${name}.png)`, name, turnId)
    await fixture.settled()
  }
  fixture.turns.set('other-turn', {
    sessionId: 'other-session',
    senderId: fixture.admin.user.id,
  })
  await end('other-session', 'other-turn')
  await end('missing-turn', 'missing-turn')
  const sender = fixture.member.user.id
  fixture.turns.set('member-turn', { sessionId: 'session-1', senderId: sender })
  await harness.env.DB.prepare(
    'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
  )
    .bind(fixture.org.id, sender)
    .run()
  await end('removed-member', 'member-turn')
  fixture.lifecycle.workspaceId = 'other-workspace'
  await end('other-workspace')
  expect(fixture.reads()).toEqual([])
  expect(warnings()).toEqual([])
})

it('keeps a picture of each message of a turn, and reads it once for a repeated end', async () => {
  const fixture = await answerPictureFixture(harness)
  fixture.runner.files.set('shots/a.png', fileOf('shots/a.png', PNG_BYTES))
  fixture.end('Checking ![Before](shots/a.png)', 'work-line')
  fixture.end('Done ![After](shots/a.png)', 'answer')
  fixture.end('Done ![After](shots/a.png)', 'answer')
  await fixture.settled()
  expect(fixture.reads().map(({ path }) => path)).toEqual([
    'shots/a.png',
    'shots/a.png',
  ])
  const rows = await fixture.rows()
  expect(rows.map(({ messageId, source }) => ({ messageId, source }))).toEqual([
    { messageId: 'work-line', source: 'shots/a.png' },
    { messageId: 'answer', source: 'shots/a.png' },
  ])
})

it('reads one picture at a time', async () => {
  const fixture = await answerPictureFixture(harness)
  fixture.runner.held = true
  const first = fixture.runner.nextRead()
  fixture.end('![a](shots/a.png) ![b](shots/b.png)')
  fixture.end('![c](shots/c.png)', 'agent-message-2')
  await first
  const waiting = {
    reads: fixture.reads().map(({ path }) => path),
    started: fixture.started(),
  }
  fixture.runner.release()
  await fixture.settled()
  expect(waiting).toEqual({ reads: ['shots/a.png'], started: 1 })
  expect(fixture.reads().map(({ path }) => path)).toEqual([
    'shots/a.png',
    'shots/b.png',
    'shots/c.png',
  ])
})

it('stores no picture of a file whose path holds a secret value', async () => {
  const fixture = await answerPictureFixture(harness, {
    TOKEN: 'private-token',
  })
  const path = 'shots/private-token.png'
  fixture.runner.files.set(path, fileOf(path, PNG_BYTES))
  fixture.end('![a](shots/%70rivate-token.png)')
  await fixture.settled()
  expect(fixture.reads().map((read) => read.path)).toEqual([path])
  expect(await fixture.rows()).toEqual([])
})
