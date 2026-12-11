import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'

import { ACCOUNT_PATHS } from '../../src/shared/account'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'
import { createHarness, type TestHarness } from '../test-support/harness'

const appDefault: AgentChoice = {
  agent: 'claude',
  model: 'standard',
  effort: 'high',
  fast: false,
}
const marked: AgentChoice = {
  agent: 'codex',
  model: 'marked',
  effort: 'low',
  fast: true,
}

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
  harness.env.CONDUCTIVE_MODELS = JSON.stringify([
    {
      agent: 'claude',
      model: 'standard',
      label: 'Standard',
      efforts: ['high'],
    },
    {
      agent: 'codex',
      model: 'marked',
      label: 'Marked',
      efforts: ['low'],
      fast: true,
    },
  ])
  harness.env.CONDUCTIVE_DEFAULT_CHOICE = JSON.stringify(appDefault)
})
afterAll(async () => harness.dispose())
afterEach(() => vi.restoreAllMocks())

async function account(cookie: string): Promise<unknown> {
  const response = await harness.request(ACCOUNT_PATHS.account, cookie)
  expect(response.status).toBe(200)
  return response.json()
}

function save(cookie: string, path: string, body: unknown) {
  return harness.request(path, cookie, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

it('saves and clears the merge queue model apart from the default model', async () => {
  const cookie = await harness.login()
  expect(await account(cookie)).toMatchObject({ mergeQueueChoice: null })
  const saved = await save(cookie, ACCOUNT_PATHS.mergeQueueModel, {
    choice: marked,
  })
  expect(saved.status).toBe(200)
  expect(await saved.json()).toEqual({ choice: marked })
  const standardFast = { ...appDefault, fast: true }
  const normalized = await save(cookie, ACCOUNT_PATHS.mergeQueueModel, {
    choice: standardFast,
  })
  expect(await normalized.json()).toEqual({ choice: appDefault })
  expect(
    (await save(cookie, ACCOUNT_PATHS.mergeQueueModel, { choice: marked }))
      .status,
  ).toBe(200)
  const otherDefault = { ...appDefault, model: 'other-default' }
  harness.env.CONDUCTIVE_DEFAULT_CHOICE = JSON.stringify(otherDefault)
  expect(await account(cookie)).toMatchObject({
    defaultChoice: otherDefault,
    mergeQueueChoice: marked,
  })
  expect(
    (await save(cookie, ACCOUNT_PATHS.defaultModel, { choice: appDefault }))
      .status,
  ).toBe(200)
  expect(await account(cookie)).toMatchObject({
    defaultChoice: appDefault,
    mergeQueueChoice: marked,
  })
  const cleared = await save(cookie, ACCOUNT_PATHS.mergeQueueModel, {
    choice: null,
  })
  expect(cleared.status).toBe(200)
  expect(await cleared.json()).toEqual({ choice: null })
  expect(await account(cookie)).toMatchObject({
    defaultChoice: appDefault,
    mergeQueueChoice: null,
  })
})

it('refuses a malformed choice and an anonymous save, and keeps the saved model', async () => {
  const cookie = await harness.login()
  expect(
    (await save(cookie, ACCOUNT_PATHS.mergeQueueModel, { choice: marked }))
      .status,
  ).toBe(200)
  const bodies = [
    {},
    { choice: 'claude' },
    { choice: { ...marked, agent: 'other' } },
    { choice: { ...marked, model: '' } },
    { choice: { ...marked, effort: 'other' } },
  ]
  for (const body of bodies) {
    const response = await save(cookie, ACCOUNT_PATHS.mergeQueueModel, body)
    expect(response.status, JSON.stringify(body)).toBe(400)
    expect(await response.json()).toMatchObject({
      error: { code: 'invalid_input' },
    })
  }
  const anonymous = await save('', ACCOUNT_PATHS.mergeQueueModel, {
    choice: null,
  })
  expect(anonymous.status).toBe(401)
  expect(await account(cookie)).toMatchObject({ mergeQueueChoice: marked })
})

it('reads a saved merge queue model that it cannot read as none, with one warning', async () => {
  const cookie = await harness.login()
  expect(
    (await save(cookie, ACCOUNT_PATHS.mergeQueueModel, { choice: marked }))
      .status,
  ).toBe(200)
  await harness.env.DB.prepare(
    "UPDATE user_preferences SET merge_queue_effort = 'retired'",
  ).run()
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(await account(cookie)).toMatchObject({
    defaultChoice: appDefault,
    mergeQueueChoice: null,
  })
  // The same read also warns that the app sets no starting favourites.
  expect(
    warn.mock.calls.filter(
      ([fields]) => fields.kind === 'saved_merge_queue_model_unreadable',
    ),
  ).toHaveLength(1)
})
