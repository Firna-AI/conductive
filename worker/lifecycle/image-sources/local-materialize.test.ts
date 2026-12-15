import { generateKeyPairSync } from 'node:crypto'

import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { createHarness, type TestHarness } from '../../test-support/harness'
import {
  localSourceFixture,
  unmappedCommands,
} from './local-source-test-support'
import { SOURCE_BRANCH } from './native-github-test-support'

const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 })
  .privateKey.export({ type: 'pkcs1', format: 'pem' })
  .toString()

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

it('clones an empty repository as a clean unborn default branch and revokes its read token', async () => {
  const fixture = await localSourceFixture(harness, privateKey, true)
  try {
    await fixture.finish()
    expect((await fixture.git('symbolic-ref', 'HEAD')).toString()).toBe(
      `refs/heads/${SOURCE_BRANCH}\n`,
    )
    expect((await fixture.git('for-each-ref')).toString()).toBe('')
    expect((await fixture.git('status', '--porcelain')).toString()).toBe('')
    expect((await fixture.git('remote', 'get-url', 'origin')).toString()).toBe(
      'https://github.com/example/source-repository.git\n',
    )
    expect(unmappedCommands(fixture)).not.toContain('/home/user')
    expect(fixture.access.requests.map((request) => request.method)).toEqual([
      'POST',
      'GET',
      'DELETE',
      'POST',
      'DELETE',
    ])
    expect(fixture.access.activeTokens).toEqual([])
    expect(
      fixture.github.requests.some((request) =>
        request.authorization?.startsWith('Basic '),
      ),
    ).toBe(true)
  } finally {
    await fixture.dispose()
  }
})
