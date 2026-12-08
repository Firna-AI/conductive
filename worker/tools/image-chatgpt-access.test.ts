import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { sessionPaths } from '../../src/shared/sessions'
import { WORKSPACE_ID } from '../chat/harness.test-support'
import { revokeWorkspaceToken } from '../lifecycle/tokens'
import { deferred } from '../model-gateway/http.test-support'
import { recordOrgSuspension } from '../operator/org-data'
import { createHarness, type TestHarness } from '../test-support/harness'
import { chatGptAccounts, imageRouteFixture } from './image-route.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

function holdFinalAccessRead(db: D1Database) {
  const entered = deferred<void>()
  const released = deferred<void>()
  let accessReads = 0
  const isAccessRead = (sql: string) =>
    sql.includes('FROM workspace_tokens t') &&
    sql.includes('LEFT JOIN org_members m')
  const statement = (
    target: D1PreparedStatement,
    hold: boolean,
  ): D1PreparedStatement =>
    new Proxy(target, {
      get(target, property, receiver) {
        if (property === 'bind')
          return (...values: unknown[]) =>
            statement(target.bind(...values), hold)
        if (property === 'first' && hold)
          return async () => {
            entered.resolve()
            await released.promise
            return target.first()
          }
        return Reflect.get(target, property, receiver)
      },
    })
  const held = new Proxy(db, {
    get(target, property, receiver) {
      if (property === 'prepare')
        return (sql: string) => {
          const hold = isAccessRead(sql) && ++accessReads === 2
          return statement(target.prepare(sql), hold)
        }
      return Reflect.get(target, property, receiver)
    },
  })
  return {
    db: held,
    entered: entered.promise,
    release: () => released.resolve(),
  }
}

it('does not start a paid request after the calling turn ends during account discovery', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const started = deferred<void>()
  const metadata = deferred<Response>()
  fixture.egress.mockImplementationOnce(() => {
    started.resolve()
    return metadata.promise
  })
  const reply = fixture.request()
  try {
    await Promise.race([
      started.promise,
      reply.then(() => {
        throw new Error('The request ended before account discovery.')
      }),
    ])
    await fixture.finish()
  } finally {
    metadata.resolve(chatGptAccounts())
  }
  const refused = await reply
  expect(refused.status).toBe(403)
  expect(await refused.json()).toMatchObject({
    error: { code: 'calling_turn_required' },
  })
  expect(fixture.egress).toHaveBeenCalledTimes(1)
})

it('checks the turn after final D1 access and Stop completes', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const held = holdFinalAccessRead(fixture.env.DB)
  fixture.env.DB = held.db
  const reply = fixture.request()
  try {
    await held.entered
    const stopped = await fixture.fetch(
      sessionPaths.interrupt(
        fixture.org.id,
        WORKSPACE_ID,
        fixture.turn.sessionId,
      ),
      { turnId: fixture.turn.turnId },
      fixture.memberCookie,
    )
    expect(stopped.status).toBe(200)
    expect(await stopped.json()).toMatchObject({
      turnId: fixture.turn.turnId,
      state: 'stopping',
    })
    held.release()
    const refused = await reply
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({
      error: { code: 'calling_turn_required' },
    })
    expect(fixture.egress).toHaveBeenCalledTimes(1)
    expect(fixture.direct).not.toHaveBeenCalled()
  } finally {
    held.release()
    await reply
  }
})

it.each(['token revocation', 'org suspension'] as const)(
  'refuses the paid request after %s during account discovery',
  async (change) => {
    const fixture = await imageRouteFixture(harness)
    await fixture.connectChatGpt()
    const started = deferred<void>()
    const metadata = deferred<Response>()
    fixture.egress.mockImplementationOnce(() => {
      started.resolve()
      return metadata.promise
    })
    const reply = fixture.request()
    try {
      await Promise.race([
        started.promise,
        reply.then(() => {
          throw new Error('The request ended before account discovery.')
        }),
      ])
      if (change === 'token revocation')
        await revokeWorkspaceToken(
          fixture.env.DB,
          WORKSPACE_ID,
          fixture.clock.now(),
        )
      else
        await recordOrgSuspension(
          fixture.env.DB,
          fixture.org.id,
          fixture.owner.id,
          fixture.clock.now(),
        )
    } finally {
      metadata.resolve(chatGptAccounts())
    }
    const refused = await reply
    expect(refused.status).toBe(401)
    expect(await refused.json()).toMatchObject({
      error: { code: 'workspace_token_invalid' },
    })
    expect(fixture.egress).toHaveBeenCalledTimes(1)
    expect(fixture.direct).not.toHaveBeenCalled()
  },
)
