import { expect, it } from 'vitest'

import { coreFixtures } from '../../test-support/fixtures/core'
import { readAccount, readLogin } from './read-core'
import { ParseError } from './parse'

it('reads older account replies without favourites as an empty list', () => {
  const read = () =>
    readAccount({ ...coreFixtures().account, favourites: undefined })
  expect(read).not.toThrow()
  expect(read().favourites).toEqual([])
})

it('reads the saved merge queue model, and an older reply without it as no saved model', () => {
  const saved = {
    agent: 'claude',
    model: 'Sonnet 5.5',
    effort: 'medium',
    fast: false,
  }
  const account = coreFixtures().account
  expect({
    saved: readAccount({ ...account, mergeQueueChoice: saved })
      .mergeQueueChoice,
    older: readAccount({ ...account, mergeQueueChoice: undefined })
      .mergeQueueChoice,
  }).toEqual({ saved, older: null })
})

it('reads endpoint metadata for both agents without keeping a key or full address', () => {
  for (const agent of ['claude', 'codex']) {
    const metadata = {
      agent,
      connected: true,
      kind: 'endpoint',
      host: 'proxy.example.test:8443',
      noReuse: false,
      updatedAt: 123,
    }
    let result: unknown
    expect(() => {
      result = readLogin({
        ...metadata,
        secret: 'private-key',
        endpoint: 'https://proxy.example.test/private',
      })
    }).not.toThrow()
    expect(result).toEqual(metadata)
  }
})

it('requires an endpoint host', () => {
  expect(() =>
    readLogin({
      agent: 'claude',
      connected: true,
      kind: 'endpoint',
      noReuse: false,
      updatedAt: 123,
    }),
  ).toThrow(new ParseError('host is not a string.'))
})

it('reads model-list metadata and refuses malformed IDs or times', () => {
  const metadata = {
    agent: 'claude',
    connected: true,
    kind: 'endpoint',
    host: 'proxy.example.test',
    noReuse: false,
    updatedAt: 123,
  }
  expect(
    readLogin({
      ...metadata,
      modelList: { missing: ['claude-opus-5-5'], checkedAt: 456 },
    }),
  ).toEqual({
    ...metadata,
    modelList: { missing: ['claude-opus-5-5'], checkedAt: 456 },
  })
  expect(() =>
    readLogin({ ...metadata, modelList: { missing: [7], checkedAt: 456 } }),
  ).toThrow(new ParseError('missing holds a value that is not a string.'))
  expect(() =>
    readLogin({ ...metadata, modelList: { missing: [], checkedAt: 'bad' } }),
  ).toThrow(new ParseError('checkedAt is not a number.'))
})

it('reads a connected Codex ChatGPT sign-in with its share setting', () => {
  expect(
    readLogin({
      agent: 'codex',
      connected: true,
      kind: 'token',
      noReuse: true,
      updatedAt: 123,
    }),
  ).toEqual({
    agent: 'codex',
    connected: true,
    kind: 'token',
    noReuse: true,
    updatedAt: 123,
  })
})
