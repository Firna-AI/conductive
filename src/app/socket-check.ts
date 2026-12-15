import { EVENT_SOCKET_PING, EVENT_SOCKET_PONG } from '../shared/events'
import type { Delay } from './events'

/** The time between two checks of an open event socket, in ms. */
const CHECK_EVERY_MS = 25_000

/** How long a check, or the first frame after the open, may take, in ms. */
const ANSWER_WAIT_MS = 10_000

/**
 * While the page shows, a last answer older than this means that checks
 * went missing, as during a sleep of the computer. The connection then
 * counts as lost.
 */
const MISSED_CHECKS_MS = CHECK_EVERY_MS + ANSWER_WAIT_MS

/** The most times that the wait for a first frame doubles. */
const MOST_DOUBLINGS = 4

/**
 * The wait for the first frame of a socket after `silentStarts` sockets in
 * a row of the same stream got no frame. It doubles each time, so a slow
 * first page cannot make a stream connect again and again.
 */
export function firstFrameWait(silentStarts: number): number {
  return ANSWER_WAIT_MS * 2 ** Math.min(silentStarts, MOST_DOUBLINGS)
}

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
 * The first frame of the socket picks the mode. The answer frame turns the
 * checks on. Any other frame comes from a Worker that does not answer
 * checks, so no check runs and the socket stays as before. No frame within
 * `firstWaitMs` of the open means a silent connection.
 *
 * Each check sends the check frame and waits for its answer. A check runs
 * after each answer and at each wake. `lost` runs once, and the checks
 * end, in these cases: the first frame does not come in time, an answer
 * does not come in time, or the page shows and checks went missing. The
 * stream then opens again after its last event, so it reads each event
 * that it missed. `lost` says whether the socket was silent from the open.
 */
export class SocketCheck {
  private readonly send: (frame: string) => void
  private readonly services: SocketCheckServices
  private readonly lost: (silent: boolean) => void
  private readonly firstWaitMs: number
  private readonly stopWake: () => void
  private mode: 'unknown' | 'checks' | 'none' = 'unknown'
  private answeredAt: number | null = null
  private cancelNext: (() => void) | null = null
  private cancelWait: (() => void) | null = null
  private ended = false

  constructor(
    send: (frame: string) => void,
    services: SocketCheckServices,
    lost: (silent: boolean) => void,
    firstWaitMs = ANSWER_WAIT_MS,
  ) {
    this.send = send
    this.services = services
    this.lost = lost
    this.firstWaitMs = firstWaitMs
    this.stopWake = services.onWake(() => this.wake())
  }

  /** The socket opened. The wait for its first frame starts. */
  open(): void {
    if (this.ended || this.mode !== 'unknown') return
    this.cancelWait = this.services.delay(this.firstWaitMs, () => {
      this.cancelWait = null
      if (this.mode === 'unknown') this.fail(true)
    })
  }

  /**
   * Takes each text frame of the socket, and says whether it was the
   * answer frame, which the stream does not read.
   */
  frame(frame: string): boolean {
    const answer = frame === EVENT_SOCKET_PONG
    if (this.ended) return answer
    if (!answer) {
      if (this.mode === 'unknown') {
        this.mode = 'none'
        this.end()
      }
      return false
    }
    this.mode = 'checks'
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
    if (this.ended || this.mode !== 'checks') return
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

  private fail(silent = false): void {
    if (this.ended) return
    this.end()
    this.lost(silent)
  }
}
