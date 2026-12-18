import { DICTATION_MAX_DURATION_MS } from '../../shared/transcriptions'
import type { DictationOwner } from './dictation-owner'
import type {
  DictationServices,
  DictationState,
  DictationView,
} from './dictation-types'
import {
  isBlocked,
  type Capture,
  type LiveRecording,
  type Recording,
} from './recorder'
import type { Transcription } from './transcription'

/** A recording from the press of Dictate to Stop or a discard. */
interface Run {
  readonly owner: DictationOwner
  live: LiveRecording | null
  /** Stops the tick of the time and the cap. */
  stopTimers: () => void
}

const idle: DictationState = { kind: 'idle' }

/** The owner whose recording or transcription runs in a state, or null. */
function busyOwner(state: DictationState): DictationOwner | null {
  return state.kind === 'starting' ||
    state.kind === 'recording' ||
    state.kind === 'transcribing'
    ? state.owner
    : null
}

/**
 * The dictation of the tab: at most one recording or transcription at a
 * time, for the draft of one owner. So one tab never sends two recordings
 * at once. The text of a transcription goes into the field of a composer
 * that shows its draft, else to the end of the draft through its owner.
 * The owner hears when a dictation of its draft starts and ends, so each
 * send of the draft waits meanwhile. When the last composer of a draft goes
 * while its recording runs, such as at a switch of session tab, the
 * recording stops and goes. A failed try keeps the recording in memory
 * until a try gives text or no speech, a discard, a new recording, or a
 * send from a composer that shows its notice.
 */
export class Dictation {
  private readonly services: DictationServices
  private state: DictationState = idle
  private readonly listeners = new Set<() => void>()
  private readonly views: DictationView[] = []
  private run: Run | null = null
  private kept: { owner: DictationOwner; recording: Recording } | null = null

  constructor(services: DictationServices) {
    this.services = services
  }

  readonly get = (): DictationState => this.state

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Whether the browser can record audio that the route takes. */
  available(): boolean {
    return this.services.device() !== null
  }

  /**
   * A press of Dictate: asks for the microphone, then records. It ends the
   * notice and drops a kept recording. It does nothing while a recording or
   * a transcription of the tab runs.
   */
  start(owner: DictationOwner): void {
    if (busyOwner(this.state) !== null) return
    const device = this.services.device()
    if (device === null) return
    this.kept = null
    const run: Run = { owner, live: null, stopTimers: () => undefined }
    this.run = run
    this.set({ kind: 'starting', owner })
    device.open().then(
      (microphone) => {
        // A discard, or a leave of the composer, while the browser asked.
        if (this.run !== run) microphone.release()
        else this.record(run, () => microphone.record(() => this.end(run)))
      },
      (error: unknown) =>
        this.fail(run, isBlocked(error) ? 'denied' : 'unavailable'),
    )
  }

  /** Stop: ends the recording of the draft of `owner`, and sends it. */
  stop(owner: DictationOwner): void {
    if (this.run?.owner === owner) this.end(this.run)
  }

  /**
   * × or Escape: drops the recording of the draft of `owner`, or the notice
   * of the draft and its kept recording. Nothing goes.
   */
  discard(owner: DictationOwner): void {
    const { run } = this
    if (run?.owner === owner) {
      this.run = null
      run.stopTimers()
      run.live?.drop()
      this.set(idle)
    } else if (this.state.kind === 'notice' && this.state.owner === owner) {
      this.kept = null
      this.set(idle)
    }
  }

  /** Try again: sends the kept recording of the draft of `owner` again. */
  retry(owner: DictationOwner): void {
    const { kept } = this
    if (kept === null || kept.owner !== owner) return
    this.kept = null
    void this.send(owner, kept.recording)
  }

  /**
   * A send from a composer that shows the notice of the draft of `owner`
   * ends that notice and its kept recording.
   */
  sent(owner: DictationOwner): void {
    if (this.state.kind !== 'notice' || this.state.owner !== owner) return
    this.kept = null
    this.set(idle)
  }

  /**
   * Notes a composer that shows the draft of `view.owner`, until the result
   * runs. When the last composer of a draft goes, its recording stops and
   * goes, and a wait for the microphone ends.
   */
  show(view: DictationView): () => void {
    this.views.push(view)
    return () => {
      const at = this.views.indexOf(view)
      if (at < 0) return
      this.views.splice(at, 1)
      const { run } = this
      if (run?.owner !== view.owner) return
      if (this.views.some((item) => item.owner === view.owner)) return
      if (run.live) this.end(run)
      else this.discard(view.owner)
    }
  }

  /**
   * A recording that could not start: the browser or macOS blocked the
   * microphone, or it could not start for another cause, such as no device
   * or a device in use. Each has its notice.
   */
  private fail(run: Run, problem: 'denied' | 'unavailable'): void {
    if (this.run !== run) return
    this.run = null
    this.set({ kind: 'notice', owner: run.owner, problem })
  }

  /** The recording runs: the time counts each second up to the cap. */
  private record(run: Run, start: () => LiveRecording): void {
    const { now, delay } = this.services
    try {
      run.live = start()
    } catch {
      this.fail(run, 'unavailable')
      return
    }
    const started = now()
    let stopTick = () => {}
    const tick = () => {
      const elapsed = now() - started
      const seconds = Math.floor(elapsed / 1000)
      this.set({ kind: 'recording', owner: run.owner, seconds })
      stopTick = delay(1000 - (elapsed % 1000), tick)
    }
    stopTick = delay(1000, tick)
    const stopCap = delay(DICTATION_MAX_DURATION_MS, () => this.end(run))
    run.stopTimers = () => {
      stopTick()
      stopCap()
    }
    this.set({ kind: 'recording', owner: run.owner, seconds: 0 })
  }

  /**
   * Ends a recording that runs, and sends it. A recording that passes the
   * body limit of the route goes nowhere: it gets the notice of a refused
   * recording, as a refusal of the route does.
   */
  private end(run: Run): void {
    if (this.run !== run || run.live === null) return
    this.run = null
    run.stopTimers()
    const { owner } = run
    this.set({ kind: 'transcribing', owner })
    void run.live.finish().then((capture: Capture) => {
      if (capture.kind === 'complete') void this.send(owner, capture.recording)
      else this.set({ kind: 'notice', owner, problem: 'refused' })
    })
  }

  /** Sends a recording, then puts its text in or shows its notice. */
  private async send(
    owner: DictationOwner,
    recording: Recording,
  ): Promise<void> {
    this.set({ kind: 'transcribing', owner })
    const outcome: Transcription =
      recording.audio.size === 0
        ? { kind: 'no-speech' }
        : await owner
            .transcribe(recording)
            .catch((): Transcription => ({ kind: 'failed' }))
    if (outcome.kind === 'text') {
      // The text goes in before the draft can go, so no send misses it.
      const view = this.views.findLast((item) => item.owner === owner)
      if (!view?.insert(outcome.text)) owner.append(outcome.text)
      this.set(idle)
      return
    }
    if (outcome.kind === 'failed' || outcome.kind === 'busy') {
      this.kept = { owner, recording }
    }
    this.set({ kind: 'notice', owner, problem: outcome.kind })
  }

  /**
   * Takes a new state. The owner whose dictation starts or ends hears it
   * first, so its draft waits with its send while the dictation runs.
   */
  private set(state: DictationState): void {
    const before = busyOwner(this.state)
    const after = busyOwner(state)
    this.state = state
    if (before !== after) {
      before?.dictating(false)
      after?.dictating(true)
    }
    for (const listener of [...this.listeners]) listener()
  }
}
