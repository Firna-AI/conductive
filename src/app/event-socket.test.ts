import { describe, expect, it } from 'vitest'

import { EVENT_SOCKET_PING, EVENT_SOCKET_PONG } from '../shared/events'
import { socketEventSource, type EventSocket } from './event-socket'
import { SOCKET_ANSWER_WAIT_MS, SOCKET_CHECK_EVERY_MS } from './socket-check'
import { ManualDelay } from './test-kit'

/** A socket that records its frames, and gets its events from the test. */
class FakeSocket extends EventTarget implements EventSocket {
  readonly sent: string[] = []
  closes = 0

  send(frame: string): void {
    this.sent.push(frame)
  }

  close(): void {
    this.closes += 1
  }

  receive(data: string): void {
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

function openSource() {
  let now = 1_000_000
  const delay = new ManualDelay()
  const wakes = new Set<() => void>()
  const sockets: FakeSocket[] = []
  const source = socketEventSource(
    'https://app.test',
    {
      now: () => now,
      delay: delay.delay,
      onWake: (listener) => {
        wakes.add(listener)
        return () => wakes.delete(listener)
      },
    },
    () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket
    },
  )
  const messages: unknown[] = []
  let closed = 0
  const close = source.open(
    { orgId: 'org', workspaceId: 'workspace', afterEventNumber: 4 },
    { message: (value) => messages.push(value), closed: () => (closed += 1) },
  )
  const socket = sockets[0]
  socket.dispatchEvent(new Event('open'))
  return {
    socket,
    delay,
    messages,
    close,
    closed: () => closed,
    wake: () => [...wakes].forEach((listener) => listener()),
    wakeListeners: () => wakes.size,
    advance: (ms: number) => (now += ms),
  }
}

describe('socketEventSource', () => {
  it('sends a check at the open and keeps the answer from the stream', async () => {
    const tab = openSource()
    expect(tab.socket.sent).toEqual([EVENT_SOCKET_PING])
    tab.socket.receive(EVENT_SOCKET_PONG)
    tab.socket.receive('{"type":"event","envelope":{"eventNumber":5}}')
    expect(tab.messages).toEqual([
      { type: 'event', envelope: { eventNumber: 5 } },
    ])
    expect(tab.delay.waits).toEqual([SOCKET_CHECK_EVERY_MS])
    await tab.delay.run(SOCKET_CHECK_EVERY_MS)
    expect(tab.socket.sent).toEqual([EVENT_SOCKET_PING, EVENT_SOCKET_PING])
  })

  it('closes the socket and reports one drop when an answer does not come', async () => {
    const tab = openSource()
    tab.socket.receive(EVENT_SOCKET_PONG)
    await tab.delay.run(SOCKET_CHECK_EVERY_MS)
    await tab.delay.run(SOCKET_ANSWER_WAIT_MS)
    expect(tab.closed()).toBe(1)
    expect(tab.socket.closes).toBe(1)
    // The late close of the browser is not a second drop.
    tab.socket.dispatchEvent(new Event('close'))
    expect(tab.closed()).toBe(1)
    expect(tab.delay.pending).toBe(0)
    expect(tab.wakeListeners()).toBe(0)
  })

  it('keeps a socket whose Worker never answers a check', async () => {
    const tab = openSource()
    await tab.delay.run(SOCKET_ANSWER_WAIT_MS)
    expect(tab.closed()).toBe(0)
    expect(tab.socket.closes).toBe(0)
    expect(tab.delay.waits).toEqual([SOCKET_CHECK_EVERY_MS])
  })

  it('reports a drop at once when a wake finds that checks went missing', () => {
    const tab = openSource()
    tab.socket.receive(EVENT_SOCKET_PONG)
    tab.advance(8 * 60 * 60 * 1000)
    tab.wake()
    expect(tab.closed()).toBe(1)
    expect(tab.socket.closes).toBe(1)
  })

  it('checks again at a wake after a recent answer, and keeps the socket', () => {
    const tab = openSource()
    tab.socket.receive(EVENT_SOCKET_PONG)
    tab.advance(5_000)
    tab.wake()
    expect(tab.closed()).toBe(0)
    expect(tab.socket.sent).toEqual([EVENT_SOCKET_PING, EVENT_SOCKET_PING])
    expect(tab.delay.waits).toEqual([SOCKET_ANSWER_WAIT_MS])
  })

  it('ends its checks when the stream closes the socket', () => {
    const tab = openSource()
    tab.close()
    expect(tab.socket.closes).toBe(1)
    expect(tab.delay.pending).toBe(0)
    expect(tab.wakeListeners()).toBe(0)
    expect(tab.closed()).toBe(0)
  })
})
