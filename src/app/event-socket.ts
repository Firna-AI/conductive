import { EVENT_SOCKET_CHECKS, workspaceEventsPath } from '../shared/events'
import type { WorkspaceEventSource } from './events'
import { SocketCheck, type SocketCheckServices } from './socket-check'

/** The socket address of a path of the Worker at `origin`. */
function socketUrl(path: string, origin: string): URL {
  const url = new URL(path, origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url
}

/** The parts of a browser socket that the event source uses. */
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
 * again after its last event.
 */
export function socketEventSource(
  origin: string,
  checks: SocketCheckServices,
  createSocket: CreateSocket = browserSocket,
): WorkspaceEventSource {
  return {
    openSocket: (path, protocol) =>
      new WebSocket(socketUrl(path, origin), protocol),
    open(target, handlers) {
      const path = workspaceEventsPath(
        target.orgId,
        target.workspaceId,
        target.afterEventNumber,
      )
      const url = socketUrl(path, origin)
      url.searchParams.set(EVENT_SOCKET_CHECKS, '1')
      const socket = createSocket(url)
      const check = new SocketCheck(
        (frame) => socket.send(frame),
        checks,
        () => {
          end()
          socket.close()
          handlers.closed()
        },
      )
      const onMessage = (event: MessageEvent) => {
        if (typeof event.data !== 'string') return
        if (check.answer(event.data)) return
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
