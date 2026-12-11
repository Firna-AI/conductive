import { afterAll, beforeAll, expect, it } from 'vitest'

import { ACCOUNT_PATHS, type SessionResponse } from '../../src/shared/account'
import { API_PATHS } from '../../src/shared/api'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import { createHarness, type TestHarness } from '../test-support/harness'
import { restackChoice } from './fix-choice'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
afterAll(async () => harness.dispose())

it('takes the merge queue model, then the saved default with its fast mode, then the app default without fast mode, which only it marks as not saved', async () => {
  harness.env.CONDUCTIVE_MODELS = JSON.stringify([
    { agent: 'claude', model: 'app', label: 'App', efforts: ['high'] },
    {
      agent: 'codex',
      model: 'saved',
      label: 'Saved',
      efforts: ['low'],
      fast: true,
    },
  ])
  harness.env.CONDUCTIVE_DEFAULT_CHOICE = JSON.stringify({
    agent: 'claude',
    model: 'app',
    effort: 'high',
    fast: true,
  })
  const cookie = await harness.login()
  const session: SessionResponse = await (
    await harness.request(API_PATHS.session, cookie)
  ).json()
  const save = async (path: string, choice: AgentChoice | null) => {
    const response = await harness.request(path, cookie, {
      method: 'PUT',
      body: JSON.stringify({ choice }),
    })
    expect(response.status).toBe(200)
  }
  const choice = () => restackChoice(harness.env, session.user.id)
  expect(await choice()).toEqual({
    choice: { agent: 'claude', model: 'app', effort: 'high', fast: false },
    saved: false,
  })
  const savedDefault: AgentChoice = {
    agent: 'codex',
    model: 'saved',
    effort: 'low',
    fast: true,
  }
  await save(ACCOUNT_PATHS.defaultModel, savedDefault)
  expect(await choice()).toEqual({ choice: savedDefault, saved: true })
  const mergeQueue: AgentChoice = {
    agent: 'claude',
    model: 'queue',
    effort: 'medium',
    fast: false,
  }
  await save(ACCOUNT_PATHS.mergeQueueModel, mergeQueue)
  expect(await choice()).toEqual({ choice: mergeQueue, saved: true })
  await save(ACCOUNT_PATHS.mergeQueueModel, null)
  expect(await choice()).toEqual({ choice: savedDefault, saved: true })
})
