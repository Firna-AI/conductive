import type { Delay } from '../../app/events'
import type { DictationOwner } from './dictation-owner'
import type { RecordingDevice } from './recorder'

/**
 * A problem of dictation, which a notice over the composer shows: the
 * microphone is blocked, or it could not start for another cause, the
 * recording had no speech, its transcription failed or met another one of
 * the member, or the route or the page refused it for its size or its type.
 * After `failed` and `busy`, the tab keeps the recording for Try again.
 */
export type DictationProblem =
  'denied' | 'unavailable' | 'no-speech' | 'failed' | 'busy' | 'refused'

/** What dictation does now in the tab, for the draft of `owner`. */
export type DictationState =
  | { kind: 'idle' }
  /** The page waits for the microphone, such as while the browser asks. */
  | { kind: 'starting'; owner: DictationOwner }
  /** A recording runs, `seconds` long so far. */
  | { kind: 'recording'; owner: DictationOwner; seconds: number }
  | { kind: 'transcribing'; owner: DictationOwner }
  /**
   * A notice over the composer of the draft, until the next press of
   * Dictate, Try again, its ×, or a send from a composer that shows it.
   */
  | { kind: 'notice'; owner: DictationOwner; problem: DictationProblem }

/**
 * A composer that shows the draft of `owner` now. A text for that draft
 * goes into its field, and else to the end of the draft through the owner.
 * Each send of a draft waits while its dictation runs, so a text never
 * comes after a send of its draft. A text for a draft that its owner no
 * longer holds, such as a draft of a stopped chat, is dropped.
 */
export interface DictationView {
  readonly owner: DictationOwner
  /** Puts the text into the field at its caret. Says whether it took it. */
  insert(text: string): boolean
}

/** The clock, the timers, and the microphone of dictation. */
export interface DictationServices {
  now: () => number
  delay: Delay
  /** The recording device of the browser, or null when it cannot record. */
  device: () => RecordingDevice | null
}
