import type { WebSocket } from 'miniflare'
import { expect, it } from 'vitest'

import { TEST_ORIGIN } from '../test-support/harness'
import { WORKSPACE_ID } from './harness.test-support'
import { createAdapterRuntime } from './adapter-runtime.test-support'
import { BROWSER_TEST_NOW } from './browser-clock.test-support'
import {
  browserControls,
  closeBrowserPeers,
  disposeBrowsers,
  seedBrowserRuntime,
} from './browser-native.test-support'
import { record } from './inputs'

// The frames are a contract with installed copies of the app.
const PING = '{"type":"browser.ping"}'
const PONG = { type: 'browser.pong' }

it('answers a tab that asks for checks at the open and at a check frame after a sleep', async () => {
  const { runtime, headers } = await createAdapterRuntime(
    'worker/chat/browser-entry.test-support.ts',
  )
  const controls = browserControls(runtime, headers)
  const sockets: WebSocket[] = []
  try {
    await seedBrowserRuntime(runtime)
    const tab = await controls.open(TEST_ORIGIN, { checks: true })
    sockets.push(tab.socket)
    expect(tab.history).toEqual(PONG)
    expect(record(await tab.inbox.next()).type).toBe('history')
    const before = await controls.request('inspect')
    // No automatic answer, so each runner frame still passes its token check.
    expect(before.autoResponse).toBeNull()
    await runtime.unsafeEvictDurableObject('chat-adapter-tests', 'Workspace', {
      name: WORKSPACE_ID,
      webSockets: 'hibernate',
    })
    tab.socket.send(PING)
    // The object handles the frames of one socket in order, so its answer
    // comes before it handles the close.
    await closeBrowserPeers(runtime, headers, tab.socket)
    await tab.closed
    expect(tab.inbox.received.map((message) => record(message).type)).toEqual([
      'browser.pong',
      'history',
      'browser.pong',
    ])
    const after = await controls.request('inspect')
    expect(after.instance).not.toBe(before.instance)
  } finally {
    await disposeBrowsers(runtime, sockets)
  }
})

it('closes a tab whose access ended at its check frame, with no answer', async () => {
  const { runtime, headers } = await createAdapterRuntime(
    'worker/chat/browser-entry.test-support.ts',
  )
  const controls = browserControls(runtime, headers)
  const sockets: WebSocket[] = []
  try {
    await seedBrowserRuntime(runtime)
    const tab = await controls.open(TEST_ORIGIN, { checks: true })
    sockets.push(tab.socket)
    await tab.inbox.next()
    // A grant lasts at most 30 seconds.
    await controls.request('clock', { now: BROWSER_TEST_NOW + 30_001 })
    tab.socket.send(PING)
    expect(await Promise.race([tab.inbox.next(), tab.closed])).toEqual({
      code: 1000,
      reason: 'Connection closed.',
    })
    expect(tab.inbox.received.map((message) => record(message).type)).toEqual([
      'browser.pong',
      'history',
    ])
  } finally {
    await disposeBrowsers(runtime, sockets)
  }
})
