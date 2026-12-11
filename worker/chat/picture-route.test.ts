import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import type { Org } from '../../src/shared/api'
import {
  chatPicturePath,
  chatPicturesPath,
  type ChatPictureKey,
} from '../../src/shared/chat-pictures'
import { WORKSPACE_RESTORE_MS } from '../../src/shared/workspaces'
import { seedWorkspace } from '../members/members-test-support'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { ANSWER_KEY, FILE_KEY, pictureFixture } from './picture.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

const NOT_FOUND = {
  error: { code: 'not_found', message: 'The picture is not available.' },
}

async function read(path: string, session: string) {
  const response = await harness.request(path, session)
  return { status: response.status, body: await response.json() }
}

/** Moves the user `other` out of the org, into an org of its own. */
async function outsideOrg(fixture: Awaited<ReturnType<typeof pictureFixture>>) {
  const db = harness.env.DB
  const org: Org = { id: 'outside-org', name: 'Outside org', role: 'admin' }
  const user = fixture.other.user
  await db.batch([
    db
      .prepare('DELETE FROM org_members WHERE org_id = ? AND user_id = ?')
      .bind(fixture.org.id, user.id),
    db
      .prepare(
        'INSERT INTO orgs (id, name, creator_user_id, created_at) VALUES (?, ?, ?, ?)',
      )
      .bind(org.id, org.name, user.id, TEST_TIME),
    db
      .prepare(
        "INSERT INTO org_members (org_id, user_id, role, joined_at) VALUES (?, ?, 'admin', ?)",
      )
      .bind(org.id, user.id, TEST_TIME),
  ])
  await seedWorkspace(harness, org, user, 'outside-workspace', undefined, null)
  return org
}

it('reads a stored picture of each kind as JSON with its bytes in base64', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.store({ key: ANSWER_KEY })
  await fixture.store({
    key: FILE_KEY,
    name: 'drawing.svg',
    bytes: new TextEncoder().encode('<svg/>'),
  })
  const answer = await harness.request(
    chatPicturePath(fixture.org.id, fixture.workspaceId, ANSWER_KEY),
    fixture.member.session,
  )
  expect(answer.status).toBe(200)
  expect(await answer.json()).toEqual({
    mediaType: 'image/png',
    sizeBytes: 4,
    content: 'iVBORw==',
  })
  const drawing = await harness.request(
    chatPicturePath(fixture.org.id, fixture.workspaceId, FILE_KEY),
    fixture.member.session,
  )
  expect(drawing.status).toBe(200)
  expect([
    drawing.headers.get('Content-Type'),
    drawing.headers.get('X-Content-Type-Options'),
    drawing.headers.get('Cache-Control'),
  ]).toEqual(['application/json', 'nosniff', 'no-store'])
  expect(await drawing.json()).toEqual({
    mediaType: 'image/svg+xml',
    sizeBytes: 6,
    content: 'PHN2Zy8+',
  })
})

it('answers 404 to a non-member, to another org, and to a key of another workspace', async () => {
  const fixture = await pictureFixture(harness)
  const outside = await outsideOrg(fixture)
  await fixture.workspace('workspace-two')
  const second: ChatPictureKey = { ...ANSWER_KEY, messageId: 'agent-message-2' }
  await fixture.store({ key: ANSWER_KEY })
  await fixture.store({ workspaceId: 'workspace-two', key: second })
  await fixture.store({
    orgId: outside.id,
    workspaceId: 'outside-workspace',
    key: FILE_KEY,
  })
  const member = fixture.member.session
  expect(
    await read(
      chatPicturePath(fixture.org.id, fixture.workspaceId, ANSWER_KEY),
      fixture.other.session,
    ),
  ).toEqual({
    status: 404,
    body: {
      error: { code: 'org_not_found', message: 'The org is not available.' },
    },
  })
  expect(
    await read(
      chatPicturePath(fixture.org.id, 'outside-workspace', FILE_KEY),
      member,
    ),
  ).toEqual({
    status: 404,
    body: {
      error: {
        code: 'workspace_not_found',
        message: 'The workspace is not available.',
      },
    },
  })
  for (const path of [
    chatPicturePath(fixture.org.id, fixture.workspaceId, second),
    chatPicturePath(fixture.org.id, fixture.workspaceId, FILE_KEY),
    chatPicturePath(fixture.org.id, fixture.workspaceId, {
      ...ANSWER_KEY,
      address: 'missing.png',
    }),
    `${chatPicturesPath(fixture.org.id, fixture.workspaceId)}?kind=answer&message=agent-message-1`,
  ])
    expect({ path, ...(await read(path, member)) }).toEqual({
      path,
      status: 404,
      body: NOT_FOUND,
    })
  expect(
    (
      await read(
        chatPicturePath(fixture.org.id, 'workspace-two', second),
        member,
      )
    ).status,
  ).toBe(200)
})

it('serves an archived workspace of a suspended org until the end of its Restore', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.workspace('removed')
  await fixture.store({ key: ANSWER_KEY })
  await fixture.store({ workspaceId: 'removed', key: ANSWER_KEY })
  await fixture.archive(
    fixture.workspaceId,
    TEST_TIME - WORKSPACE_RESTORE_MS + 1,
  )
  await fixture.archive('removed', TEST_TIME - WORKSPACE_RESTORE_MS)
  await harness.env.DB.prepare('UPDATE orgs SET suspended_at = ? WHERE id = ?')
    .bind(TEST_TIME, fixture.org.id)
    .run()
  const path = (workspaceId: string) =>
    chatPicturePath(fixture.org.id, workspaceId, ANSWER_KEY)
  expect(
    (await read(path(fixture.workspaceId), fixture.member.session)).status,
  ).toBe(200)
  expect(await read(path('removed'), fixture.member.session)).toEqual({
    status: 404,
    body: NOT_FOUND,
  })
  expect(await fixture.rows()).toHaveLength(2)
})
