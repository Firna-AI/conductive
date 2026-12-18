import type { Delay } from '../../app/events'
import type { FieldOwner } from '../components/chip-field/field-plugins'
import type { Recording, RecordingDevice } from './recorder'
import type { Transcription } from './transcription'

/**
 * A problem of dictation, which a notice over the composer shows: the
 * microphone is blocked, or it could not start for another cause, the
 * recording had no speech, its transcription failed or met another one of
 * the member, or the route refused it. After `failed` and `busy`, the tab
 * keeps the recording for Try again.
 */
export type DictationProblem =
  'denied' | 'unavailable' | 'no-speech' | 'failed' | 'busy' | 'refused'

/** What dictation does now in the tab, for the draft of `owner`. */
export type DictationState =
  | { kind: 'idle' }
  /** The page waits for the microphone, such as while the browser asks. */
  | { kind: 'starting'; owner: FieldOwner }
  /** A recording runs, `seconds` long so far. */
  | { kind: 'recording'; owner: FieldOwner; seconds: number }
  | { kind: 'transcribing'; owner: FieldOwner }
  /**
   * A notice over the composer of the draft, until the next press of
   * Dictate, Try again, its ×, or a send.
   */
  | { kind: 'notice'; owner: FieldOwner; problem: DictationProblem }

/** The draft that a dictation fills, as its composer gives it at a press. */
export interface DictationTarget {
  /** The identity of the draft, as `FieldOwner` says. */
  readonly owner: FieldOwner
  /** Turns a recording into text, in the org of the composer. */
  transcribe(recording: Recording): Promise<Transcription>
  /**
   * Puts the text at the end of the draft while no composer takes it. It
   * drops the text when the draft was sent or is gone.
   */
  append(text: string): void
}

/** A composer that shows the draft of `owner` now. */
export interface DictationView {
  readonly owner: FieldOwner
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
