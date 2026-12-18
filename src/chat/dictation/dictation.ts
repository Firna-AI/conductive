import { DICTATION_MAX_DURATION_MS } from '../../shared/transcriptions'
import type { FieldOwner } from '../components/chip-field/field-plugins'
import type {
  DictationServices,
  DictationState,
  DictationTarget,
  DictationView,
} from './dictation-types'
import { isBlocked, type LiveRecording, type Recording } from './recorder'
import type { Transcription } from './transcription'

/** A recording from the press of Dictate to Stop or a discard. */
interface Run {
  readonly target: DictationTarget
  live: LiveRecording | null
  /** Stops the tick of the time and the cap. */
  stopTimers: () => void
}

const idle: DictationState = { kind: 'idle' }

/**
 * The dictation of the tab: at most one recording or transcription at a
 * time, for the draft of one composer. So one tab never sends two
 * recordings at once. The text of a transcription goes into the field of a
 * composer that shows its draft, else to the end of the draft. When the
 * last composer of a draft goes while its recording runs, such as at a
 * switch of session tab, the recording stops and goes. A failed try keeps
 * the recording in memory until a try gives text or no speech, a discard,
 * a new recording, or a send of its draft.
 */
export class Dictation {
  private readonly services: DictationServices
  private state: DictationState = idle
  private readonly listeners = new Set<() => void>()
  private readonly views: DictationView[] = []
  private run: Run | null = null
  private kept: { target: DictationTarget; recording: Recording } | null = null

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
  start(target: DictationTarget): void {
    const { kind } = this.state
    if (kind === 'starting' || kind === 'recording' || kind === 'transcribing')
      return
    const device = this.services.device()
    if (device === null) return
    this.kept = null
    const run: Run = { target, live: null, stopTimers: () => undefined }
    this.run = run
    this.set({ kind: 'starting', owner: target.owner })
    device.open().then(
      (microphone) => {
        // A discard, or a leave of the composer, while the browser asked.
        if (this.run !== run) microphone.release()
        else this.record(run, () => microphone.record(() => this.end(run)))
      },
      (error: unknown) => this.fail(run, isBlocked(error) ? 'denied' : null),
    )
  }

  /** Stop: ends the recording of the draft of `owner`, and sends it. */
  stop(owner: FieldOwner): void {
    if (this.run?.target.owner === owner) this.end(this.run)
  }

  /**
   * × or Escape: drops the recording of the draft of `owner`, or the notice
   * of the draft and its kept recording. Nothing goes.
   */
  discard(owner: FieldOwner): void {
    const { run } = this
    if (run?.target.owner === owner) {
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
  retry(owner: FieldOwner): void {
    const { kept } = this
    if (kept === null || kept.target.owner !== owner) return
    this.kept = null
    void this.send(kept.target, kept.recording)
  }

  /** A send of the draft of `owner` ends its notice and its kept recording. */
  sent(owner: FieldOwner): void {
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
      if (run?.target.owner !== view.owner) return
      if (this.views.some((item) => item.owner === view.owner)) return
      if (run.live) this.end(run)
      else this.discard(view.owner)
    }
  }

  /**
   * A recording that could not start. A blocked microphone shows its
   * notice. Any other failure of the microphone or the recorder shows the
   * notice of no speech, whose words ask the member to check the
   * microphone.
   */
  private fail(run: Run, problem: 'denied' | null): void {
    if (this.run !== run) return
    this.run = null
    const owner = run.target.owner
    this.set({ kind: 'notice', owner, problem: problem ?? 'no-speech' })
  }

  /** The recording runs: the time counts each second up to the cap. */
  private record(run: Run, start: () => LiveRecording): void {
    const { now, delay } = this.services
    try {
      run.live = start()
    } catch {
      this.fail(run, null)
      return
    }
    const started = now()
    let stopTick = () => {}
    const tick = () => {
      const elapsed = now() - started
      this.set({
        kind: 'recording',
        owner: run.target.owner,
        seconds: Math.floor(elapsed / 1000),
      })
      stopTick = delay(1000 - (elapsed % 1000), tick)
    }
    stopTick = delay(1000, tick)
    const stopCap = delay(DICTATION_MAX_DURATION_MS, () => this.end(run))
    run.stopTimers = () => {
      stopTick()
      stopCap()
    }
    this.set({ kind: 'recording', owner: run.target.owner, seconds: 0 })
  }

  /** Ends a recording that runs, and sends it. */
  private end(run: Run): void {
    if (this.run !== run || run.live === null) return
    this.run = null
    run.stopTimers()
    this.set({ kind: 'transcribing', owner: run.target.owner })
    void run.live.finish().then((recording) => this.send(run.target, recording))
  }

  /** Sends a recording, then puts its text in or shows its notice. */
  private async send(
    target: DictationTarget,
    recording: Recording,
  ): Promise<void> {
    const { owner } = target
    this.set({ kind: 'transcribing', owner })
    const outcome: Transcription =
      recording.audio.size === 0
        ? { kind: 'no-speech' }
        : await target
            .transcribe(recording)
            .catch((): Transcription => ({ kind: 'failed' }))
    if (outcome.kind === 'text') {
      this.set(idle)
      const view = this.views.findLast((item) => item.owner === owner)
      if (!view?.insert(outcome.text)) target.append(outcome.text)
      return
    }
    if (outcome.kind === 'failed' || outcome.kind === 'busy') {
      this.kept = { target, recording }
    }
    this.set({ kind: 'notice', owner, problem: outcome.kind })
  }

  private set(state: DictationState): void {
    this.state = state
    for (const listener of [...this.listeners]) listener()
  }
}
