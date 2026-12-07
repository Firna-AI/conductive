import { afterEach, expect, it, vi } from 'vitest'

import {
  githubActionJson,
  githubJson,
  githubRequest,
} from '../github/transport'
import { barrier } from '../previews/stream-test-support'
import { refreshGitHubTokens } from '../security/github-refresh'
import { GitHubRequestInChatQueue } from './queue-mark'
import { ChatQueue } from './queue-turn'

const GITHUB_ENV = { GITHUB_CLIENT_ID: 'client', GITHUB_CLIENT_SECRET: 'x' }

function fakeGitHub() {
  const requests: string[] = []
  const fetch = async (request: Request) => {
    requests.push(new URL(request.url).pathname)
    return Response.json({
      access_token: 'access',
      refresh_token: 'refresh',
      expires_in: 28_800,
      refresh_token_expires_in: 15_897_600,
    })
  }
  return { fetch, requests }
}

const requests = {
  'an API request': (fetch: (request: Request) => Promise<Response>) =>
    githubJson(fetch, githubRequest('/user', 'token')),
  'an action request': (fetch: (request: Request) => Promise<Response>) =>
    githubActionJson(fetch, githubRequest('/user', 'token'), [200]),
  'a token refresh': (fetch: (request: Request) => Promise<Response>) =>
    refreshGitHubTokens(GITHUB_ENV, 'refresh', { fetch, now: () => 0 }),
}

afterEach(() => {
  vi.restoreAllMocks()
})

it.each(Object.entries(requests))(
  'fails %s that starts while its turn holds the chat queue',
  async (_name, send) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const github = fakeGitHub()
    const queue = new ChatQueue()
    await expect(queue.run(() => send(github.fetch))).rejects.toBeInstanceOf(
      GitHubRequestInChatQueue,
    )
    expect(github.requests).toEqual([])
    expect(warn.mock.calls).toEqual([
      [expect.objectContaining({ kind: 'github_request_in_chat_queue' })],
    ])
  },
)

it.each(Object.entries(requests))(
  'sends %s from an outside call of a turn',
  async (_name, send) => {
    const warn = vi.spyOn(console, 'warn')
    const github = fakeGitHub()
    const queue = new ChatQueue()
    await queue.run((turn) => turn.outside(() => send(github.fetch)))
    expect(github.requests).toHaveLength(1)
    expect(warn).not.toHaveBeenCalled()
  },
)

it('sends a request of work that a turn started after the turn ends', async () => {
  const warn = vi.spyOn(console, 'warn')
  const github = fakeGitHub()
  const queue = new ChatQueue()
  const ended = barrier<void>()
  let later: Promise<unknown> = Promise.resolve()
  await queue.run(async () => {
    later = ended.promise.then(() => requests['an API request'](github.fetch))
  })
  ended.resolve()
  await later
  expect(github.requests).toEqual(['/user'])
  expect(warn).not.toHaveBeenCalled()
})

it('sends a request of work that an outside call started after the turn takes the queue again', async () => {
  const warn = vi.spyOn(console, 'warn')
  const github = fakeGitHub()
  const queue = new ChatQueue()
  const returned = barrier<void>()
  let later: Promise<unknown> = Promise.resolve()
  await queue.run(async (turn) => {
    await turn.outside(async () => {
      later = returned.promise.then(() =>
        requests['an API request'](github.fetch),
      )
    })
    returned.resolve()
    await later
  })
  expect(github.requests).toEqual(['/user'])
  expect(warn).not.toHaveBeenCalled()
})

it('fails a request after an outside call returns to the turn', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const github = fakeGitHub()
  const queue = new ChatQueue()
  await expect(
    queue.run(async (turn) => {
      await turn.outside(async () => undefined)
      return requests['an API request'](github.fetch)
    }),
  ).rejects.toBeInstanceOf(GitHubRequestInChatQueue)
  expect(github.requests).toEqual([])
})
