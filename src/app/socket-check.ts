import { EVENT_SOCKET_PING, EVENT_SOCKET_PONG } from '../shared/events'
import type { Delay } from './events'

/** The time between two checks of an open event socket, in ms. */
export const SOCKET_CHECK_EVERY_MS = 25_000

/** How long a check waits for its answer, in ms. */
export const SOCKET_ANSWER_WAIT_MS = 10_000

/**
 * At a wake, a last answer older than this means that checks went missing,
 * as during a sleep of the computer. The connection then counts as lost.
 */
const MISSED_CHECKS_MS = SOCKET_CHECK_EVERY_MS + SOCKET_ANSWER_WAIT_MS

/** What a socket check needs from outside. Tests give their own. */
export interface SocketCheckServices {
  now: () => number
  delay: Delay
  /**
   * Calls the listener when the page shows again or the network comes
   * back. The result ends the listening.
   */
  onWake: (listener: () => void) => () => void
}

/**
 * The calls of a page that show a likely wake: the page shows again, or
 * the browser goes back online.
 */
export function windowWake(target: Window): SocketCheckServices['onWake'] {
  return (listener) => {
    const shown = () => {
      if (target.document.visibilityState === 'visible') listener()
    }
    target.addEventListener('online', listener)
    target.document.addEventListener('visibilitychange', shown)
    return () => {
      target.removeEventListener('online', listener)
      target.document.removeEventListener('visibilitychange', shown)
    }
  }
}

/**
 * Checks that one open event socket still reaches the Worker. A socket can
 * stay open in the browser after its connection is gone, as after a sleep,
 * and then it gets no event and no close.
 *
 * Each check sends the check frame and waits for its answer. A check runs
 * at the open, then after each answer, and at each wake. When an answer
 * does not come in time, or a wake finds that checks went missing, `lost`
 * runs once and the checks end. The stream then opens again after its
 * last event, so it reads each event that it missed.
 *
 * Until the first answer, a missing answer loses nothing, so a Worker that
 * does not answer keeps the socket as before.
 */
export class SocketCheck {
  private readonly send: (frame: string) => void
  private readonly services: SocketCheckServices
  private readonly lost: () => void
  private readonly stopWake: () => void
  private answeredAt: number | null = null
  private cancelNext: (() => void) | null = null
  private cancelWait: (() => void) | null = null
  private opened = false
  private ended = false

  constructor(
    send: (frame: string) => void,
    services: SocketCheckServices,
    lost: () => void,
  ) {
    this.send = send
    this.services = services
    this.lost = lost
    this.stopWake = services.onWake(() => this.wake())
  }

  /** The socket opened. The first check starts. */
  open(): void {
    this.opened = true
    this.check()
  }

  /** Takes the answer frame, and says whether `frame` was one. */
  answer(frame: string): boolean {
    if (frame !== EVENT_SOCKET_PONG) return false
    if (this.ended) return true
    this.answeredAt = this.services.now()
    this.cancelWait?.()
    this.cancelWait = null
    this.next()
    return true
  }

  /** Ends the checks, as at a close of the socket. */
  end(): void {
    if (this.ended) return
    this.ended = true
    this.stopWake()
    this.cancelNext?.()
    this.cancelWait?.()
    this.cancelNext = null
    this.cancelWait = null
  }

  private wake(): void {
    if (this.ended || !this.opened) return
    const answeredAt = this.answeredAt
    if (
      answeredAt !== null &&
      this.services.now() - answeredAt > MISSED_CHECKS_MS
    ) {
      this.fail()
      return
    }
    this.check()
  }

  private check(): void {
    // A check that already waits ends sooner than a new one would.
    if (this.ended || this.cancelWait !== null) return
    this.cancelNext?.()
    this.cancelNext = null
    this.send(EVENT_SOCKET_PING)
    this.cancelWait = this.services.delay(SOCKET_ANSWER_WAIT_MS, () => {
      this.cancelWait = null
      if (this.answeredAt !== null) this.fail()
      else this.next()
    })
  }

  private next(): void {
    if (this.ended) return
    this.cancelNext?.()
    this.cancelNext = this.services.delay(SOCKET_CHECK_EVERY_MS, () => {
      this.cancelNext = null
      this.check()
    })
  }

  private fail(): void {
    if (this.ended) return
    this.end()
    this.lost()
  }
}
