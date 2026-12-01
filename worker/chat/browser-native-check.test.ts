import type { WebSocket } from 'miniflare'
import { expect, it } from 'vitest'

import { EVENT_SOCKET_PING, EVENT_SOCKET_PONG } from '../../src/shared/events'
import { WORKSPACE_ID } from './harness.test-support'
import { createAdapterRuntime } from './adapter-runtime.test-support'
import {
  browserControls,
  disposeBrowsers,
  seedBrowserRuntime,
} from './browser-native.test-support'

it('answers the check frame of an events socket, also while the object sleeps and after it wakes', async () => {
  const { runtime, headers } = await createAdapterRuntime(
    'worker/chat/browser-entry.test-support.ts',
  )
  const controls = browserControls(runtime, headers)
  const sockets: WebSocket[] = []
  try {
    await seedBrowserRuntime(runtime)
    const tab = await controls.open()
    sockets.push(tab.socket)
    const pair = { request: EVENT_SOCKET_PING, response: EVENT_SOCKET_PONG }
    const before = await controls.request('inspect')
    expect(before.autoResponse).toEqual(pair)
    tab.socket.send(EVENT_SOCKET_PING)
    expect(await tab.inbox.next()).toEqual(JSON.parse(EVENT_SOCKET_PONG))
    // The frame of a sleeping object gets its answer too.
    await runtime.unsafeEvictDurableObject('chat-adapter-tests', 'Workspace', {
      name: WORKSPACE_ID,
      webSockets: 'hibernate',
    })
    tab.socket.send(EVENT_SOCKET_PING)
    expect(await tab.inbox.next()).toEqual(JSON.parse(EVENT_SOCKET_PONG))
    // The platform keeps the answer of the object across its sleep.
    const after = await controls.request('inspect')
    expect(after.instance).not.toBe(before.instance)
    expect(after.autoResponse).toEqual(pair)
  } finally {
    await disposeBrowsers(runtime, sockets)
  }
})
