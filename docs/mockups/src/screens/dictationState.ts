import type { Viewport } from '@mokly/mokly'
import type { ComposerDictation } from '../components/chat/ComposerDictation'
import type { DictationPages } from '../dictationPaths'
import {
  dictatedText,
  endingSeconds,
  recordingSeconds,
} from '../fixtures/dictation'

/**
 * The dictation of the composer of a workspace: Dictate at rest before
 * Send, a recording at 0:12, a recording 15 seconds before the cap, the
 * recording that turns into text, or the text in the field after Stop. The
 * other states draw a notice over the composer, with Dictate at rest: a
 * blocked microphone, a microphone that could not start, a failed
 * transcription, a recording that the route refused for its size or its
 * type, a recording with no speech, or another dictation of the member that
 * still runs (dictation decision 4 D). Every composer shows Dictate at
 * rest, and only the pages of dictation set the other states.
 */
const dictationStates = [
  'idle',
  'recording',
  'ending',
  'transcribing',
  'inserted',
  'denied',
  'unavailable',
  'failed',
  'refused',
  'no-speech',
  'busy',
] as const

type DictationState = (typeof dictationStates)[number]

/** The states of dictation that have a notice over the composer. */
export type DictationProblem = Extract<
  DictationState,
  'denied' | 'unavailable' | 'failed' | 'refused' | 'no-speech' | 'busy'
>

/** The workspace property of dictation, which is at rest by default. */
export const dictationProperty = { enum: dictationStates } as const

/**
 * The dictation of a New workspace form, on the page and in the dialog:
 * Dictate at rest, as every form has it, or a recording at 0:12, as the
 * pages of dictation draw.
 */
export const formDictationProperty = { enum: ['idle', 'recording'] } as const

/**
 * Dictate in the bar for a state, with the screens that its buttons lead to.
 * A notice keeps Dictate at rest, and so does the text after Stop.
 */
export function dictationControl(
  state: DictationState,
  pages: DictationPages,
): ComposerDictation {
  if (state === 'transcribing') return { state }
  if (state === 'recording' || state === 'ending') {
    return {
      state: 'recording',
      seconds: state === 'ending' ? endingSeconds : recordingSeconds,
      to: pages.transcribing,
      discardTo: pages.idle,
    }
  }
  return { state: 'idle', to: pages.recording }
}

/**
 * The draft after Stop: the text of the recording, which went in at the
 * caret of the empty field. A computer gives the field the focus, so the
 * caret stands after the text, and Enter sends it. A phone keeps its
 * keyboard closed, so it draws no caret.
 */
export function dictatedDraft(
  state: DictationState | undefined,
  viewport: Viewport,
): { draft: string; caret?: number } | undefined {
  if (state !== 'inserted') return undefined
  if (viewport === 'mobile') return { draft: dictatedText }
  return { draft: dictatedText, caret: dictatedText.length }
}

/** Whether a state has a notice over the composer. */
export function isDictationProblem(
  state: DictationState | undefined,
): state is DictationProblem {
  return (
    state === 'denied' ||
    state === 'unavailable' ||
    state === 'failed' ||
    state === 'refused' ||
    state === 'no-speech' ||
    state === 'busy'
  )
}
