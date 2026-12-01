import { describe, expect, it } from 'vitest'

import { socketEventSource, type EventSocket } from './event-socket'
import { ManualDelay } from './test-kit'

// The frames are a contract with the Worker, so the tests write them out.
const PING = '{"type":"browser.ping"}'
const PONG = '{"type":"browser.pong"}'

/** A socket that records its frames, and gets its events from the test. */
class FakeSocket extends EventTarget implements EventSocket {
  readonly sent: string[] = []
  readonly url: URL
  closes = 0

  constructor(url: URL) {
    super()
    this.url = url
  }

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
  let visible = true
  const delay = new ManualDelay()
  const wakes = new Set<() => void>()
  const sockets: FakeSocket[] = []
  const source = socketEventSource(
    'https://app.test',
    {
      now: () => now,
      delay: delay.delay,
      visible: () => visible,
      onWake: (listener) => {
        wakes.add(listener)
        return () => wakes.delete(listener)
      },
    },
    (url) => {
      const socket = new FakeSocket(url)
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
    hide: () => (visible = false),
  }
}

/** A tab whose Worker gave its answer at the open. */
function answeredSource() {
  const tab = openSource()
  tab.socket.receive(PONG)
  return tab
}

describe('socketEventSource', () => {
  it('asks for checks, and keeps the answers from the stream', async () => {
    const tab = openSource()
    expect(tab.socket.url.searchParams.get('checks')).toBe('1')
    expect(tab.socket.url.searchParams.get('after')).toBe('4')
    expect(tab.socket.sent).toEqual([])
    tab.socket.receive(PONG)
    tab.socket.receive('{"type":"event","envelope":{"eventNumber":5}}')
    expect(tab.messages).toEqual([
      { type: 'event', envelope: { eventNumber: 5 } },
    ])
    expect(tab.delay.waits).toEqual([25_000])
    await tab.delay.run(25_000)
    expect(tab.socket.sent).toEqual([PING])
    expect(tab.delay.waits).toEqual([10_000])
  })

  it('closes the socket and reports one drop when an answer does not come', async () => {
    const tab = answeredSource()
    await tab.delay.run(25_000)
    await tab.delay.run(10_000)
    expect(tab.closed()).toBe(1)
    expect(tab.socket.closes).toBe(1)
    // The late close of the browser is not a second drop.
    tab.socket.dispatchEvent(new Event('close'))
    expect(tab.closed()).toBe(1)
    expect(tab.delay.pending).toBe(0)
    expect(tab.wakeListeners()).toBe(0)
  })

  it('sends no check to a Worker that gives no answer at the open', async () => {
    const tab = openSource()
    expect(tab.delay.waits).toEqual([10_000])
    await tab.delay.run(10_000)
    tab.advance(60 * 60 * 1000)
    tab.wake()
    expect(tab.socket.sent).toEqual([])
    expect(tab.closed()).toBe(0)
    expect(tab.socket.closes).toBe(0)
    expect(tab.delay.pending).toBe(0)
  })

  it('reports a drop at once when the page shows more than 35 seconds after the last answer', () => {
    const tab = answeredSource()
    tab.advance(35_001)
    tab.wake()
    expect(tab.closed()).toBe(1)
    expect(tab.socket.closes).toBe(1)
  })

  it('checks at a wake 35 seconds after the last answer, and keeps the socket', () => {
    const tab = answeredSource()
    tab.advance(35_000)
    tab.wake()
    expect(tab.closed()).toBe(0)
    expect(tab.socket.sent).toEqual([PING])
    expect(tab.delay.waits).toEqual([10_000])
  })

  it('reports a drop at once when a check timer runs late while the page shows', async () => {
    const tab = answeredSource()
    tab.advance(35_001)
    await tab.delay.run(25_000)
    expect(tab.socket.sent).toEqual([])
    expect(tab.closed()).toBe(1)
  })

  it('checks when a timer runs late in a hidden page, which runs its timers late', async () => {
    const tab = answeredSource()
    tab.hide()
    tab.advance(60_000)
    await tab.delay.run(25_000)
    tab.wake()
    expect(tab.socket.sent).toEqual([PING])
    expect(tab.closed()).toBe(0)
  })

  it('ends its checks when the stream closes the socket', () => {
    const tab = answeredSource()
    tab.close()
    expect(tab.socket.closes).toBe(1)
    expect(tab.delay.pending).toBe(0)
    expect(tab.wakeListeners()).toBe(0)
    expect(tab.closed()).toBe(0)
  })
})
