import { EVENT_SOCKET_PING, EVENT_SOCKET_PONG } from '../shared/events'
import type { Delay } from './events'

/** The time between two checks of an open event socket, in ms. */
const CHECK_EVERY_MS = 25_000

/** How long a check, or the first answer at the open, may take, in ms. */
const ANSWER_WAIT_MS = 10_000

/**
 * While the page shows, a last answer older than this means that checks
 * went missing, as during a sleep of the computer. The connection then
 * counts as lost.
 */
const MISSED_CHECKS_MS = CHECK_EVERY_MS + ANSWER_WAIT_MS

/** What a socket check needs from outside. Tests give their own. */
export interface SocketCheckServices {
  now: () => number
  delay: Delay
  /** Whether the page shows. A hidden page can run its timers late. */
  visible: () => boolean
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
 * The Worker answers once at the open. Each later check sends the check
 * frame and waits for its answer. A check runs after each answer and at
 * each wake. `lost` runs once, and the checks end, in these cases: an
 * answer does not come in time, or the page shows and checks went missing.
 * The stream then opens again after its last event, so it reads each
 * event that it missed.
 *
 * A Worker that gives no answer at the open does not answer checks. Then
 * no check runs, and the socket stays as before.
 */
export class SocketCheck {
  private readonly send: (frame: string) => void
  private readonly services: SocketCheckServices
  private readonly lost: () => void
  private readonly stopWake: () => void
  private answeredAt: number | null = null
  private cancelNext: (() => void) | null = null
  private cancelWait: (() => void) | null = null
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

  /** The socket opened. The wait for the first answer starts. */
  open(): void {
    if (this.ended || this.answeredAt !== null) return
    this.cancelWait = this.services.delay(ANSWER_WAIT_MS, () => {
      this.cancelWait = null
      if (this.answeredAt === null) this.end()
    })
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
    if (this.ended || this.answeredAt === null) return
    if (this.missed()) this.fail()
    else this.check()
  }

  /** The page shows, and its last answer is too old for the checks. */
  private missed(): boolean {
    const answeredAt = this.answeredAt
    return (
      answeredAt !== null &&
      this.services.visible() &&
      this.services.now() - answeredAt > MISSED_CHECKS_MS
    )
  }

  private check(): void {
    // A check that already waits ends sooner than a new one would.
    if (this.ended || this.cancelWait !== null) return
    this.cancelNext?.()
    this.cancelNext = null
    this.send(EVENT_SOCKET_PING)
    this.cancelWait = this.services.delay(ANSWER_WAIT_MS, () => {
      this.cancelWait = null
      this.fail()
    })
  }

  private next(): void {
    if (this.ended) return
    this.cancelNext?.()
    this.cancelNext = this.services.delay(CHECK_EVERY_MS, () => {
      this.cancelNext = null
      // A late timer in a page that shows means that the page could not
      // run, as during a sleep.
      if (this.missed()) this.fail()
      else this.check()
    })
  }

  private fail(): void {
    if (this.ended) return
    this.end()
    this.lost()
  }
}
