import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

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
