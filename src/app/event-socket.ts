import { workspaceEventsPath } from '../shared/events'
import type { WorkspaceEventSource } from './events'
import {
  firstFrameWait,
  SocketCheck,
  type SocketCheckServices,
} from './socket-check'

/** The socket address of a path of the Worker at `origin`. */
function socketUrl(path: string, origin: string): URL {
  const url = new URL(path, origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url
}

/**
 * The parts of a browser socket that the event source uses.
 * @internal Exported for tests.
 */
export type EventSocket = Pick<
  WebSocket,
  'addEventListener' | 'removeEventListener' | 'send' | 'close'
>

/** Opens a socket at an address. Tests give a fake socket. */
export type CreateSocket = (url: URL) => EventSocket

const browserSocket: CreateSocket = (url) => new WebSocket(url)

/**
 * The sockets of the Worker at `origin`: the event socket of a workspace,
 * and its terminal. The Mac app gives the origin of its Worker, so both
 * reach the same Worker as its API.
 *
 * Each event socket checks its connection, as `SocketCheck` says. A lost
 * connection closes the socket and counts as a drop, so the stream opens
 * again after its last event. The source counts the silent sockets in a row
 * of each stream, so that each next socket waits longer for its first
 * frame.
 */
export function socketEventSource(
  origin: string,
  checks: SocketCheckServices,
  createSocket: CreateSocket = browserSocket,
): WorkspaceEventSource {
  const silentStarts = new Map<string, number>()
  return {
    openSocket: (path, protocol) =>
      new WebSocket(socketUrl(path, origin), protocol),
    open(target, handlers) {
      const path = workspaceEventsPath(
        target.orgId,
        target.workspaceId,
        target.afterEventNumber,
        { checks: true },
      )
      const stream = `${target.orgId}/${target.workspaceId}/${target.afterEventNumber}`
      const silent = silentStarts.get(stream) ?? 0
      const socket = createSocket(socketUrl(path, origin))
      const check = new SocketCheck(
        (frame) => socket.send(frame),
        checks,
        (wasSilent) => {
          if (wasSilent) silentStarts.set(stream, silent + 1)
          end()
          socket.close()
          handlers.closed()
        },
        firstFrameWait(silent),
      )
      const onMessage = (event: MessageEvent) => {
        if (typeof event.data !== 'string') return
        silentStarts.delete(stream)
        if (check.frame(event.data)) return
        let value: unknown
        try {
          value = JSON.parse(event.data)
        } catch {
          return
        }
        handlers.message(value)
      }
      const onOpen = () => check.open()
      const onClose = () => {
        end()
        handlers.closed()
      }
      const end = () => {
        check.end()
        socket.removeEventListener('open', onOpen)
        socket.removeEventListener('message', onMessage)
        socket.removeEventListener('close', onClose)
      }
      socket.addEventListener('open', onOpen)
      socket.addEventListener('message', onMessage)
      socket.addEventListener('close', onClose)
      return () => {
        end()
        socket.close()
      }
    },
  }
}
