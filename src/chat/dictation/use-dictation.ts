import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type RefObject,
} from 'react'
import { useTouch } from '../../ui/components/common/touch'
import { browserDelay } from '../../app/events'
import type { FieldHandle } from '../components/chip-field/focus-plugins'
import { useLatest } from '../components/chip-field/use-latest'
import { Dictation } from './dictation'
import type { DictationOwner } from './dictation-owner'
import type { DictationProblem, DictationState } from './dictation-types'
import { browserRecordingDevice } from './recorder'

/**
 * The dictation of the tab, which every composer shares, so one tab runs
 * one recording or transcription at a time. A test gives its own, with its
 * clock.
 */
export const DictationContext = createContext(
  new Dictation({
    now: () => Date.now(),
    delay: browserDelay,
    device: browserRecordingDevice,
  }),
)

/** Dictate in a composer: what its bar and its notice show, and its actions. */
export interface ComposerDictation {
  /** The browser can record audio that the route takes, so Dictate shows. */
  readonly shows: boolean
  /**
   * Dictate, which is off while the field takes no input or another
   * dictation of the tab runs, or Stop with the time, or the spinner.
   */
  readonly control:
    | { kind: 'dictate'; off: boolean }
    | { kind: 'recording'; seconds: number }
    | { kind: 'transcribing' }
  /**
   * A recording of the draft or its transcription runs, also while the page
   * waits for the microphone. On a phone Dictate keeps the place of Send.
   * The draft waits with its send meanwhile, through its owner.
   */
  readonly runs: boolean
  /** The problem that the notice over the composer shows, or null. */
  readonly problem: DictationProblem | null
  /** Dictate: starts a recording. */
  press(): void
  /** Stop: ends the recording, and sends it. */
  stop(): void
  /** ×: drops the recording, or the kept recording and its notice. */
  discard(): void
  /** Try again: sends the kept recording again. */
  retry(): void
  /** A send from this composer ends the notice and its kept recording. */
  sent(): void
  /** Escape in the field: drops a recording. Says whether it took the key. */
  escape(): boolean
}

/** A recording or a transcription of the tab, for any draft. */
type Busy = Extract<
  DictationState,
  { kind: 'starting' | 'recording' | 'transcribing' }
>

/** Whether a recording or a transcription runs in the tab. */
function busy(state: DictationState): state is Busy {
  return (
    state.kind === 'starting' ||
    state.kind === 'recording' ||
    state.kind === 'transcribing'
  )
}

/** Whether a recording or a transcription of the draft of `owner` runs. */
function runsFor(state: DictationState, owner: DictationOwner): boolean {
  return busy(state) && state.owner === owner
}

function useDictationState(dictation: Dictation): DictationState {
  return useSyncExternalStore(dictation.subscribe, dictation.get, dictation.get)
}

/**
 * Dictation for a form that shares its draft with a composer, such as New
 * workspace: whether it runs, so the send waits, and the end of its notice
 * at a send.
 */
export function useDraftDictation(owner: DictationOwner): {
  runs: boolean
  sent: () => void
} {
  const dictation = useContext(DictationContext)
  const state = useDictationState(dictation)
  return { runs: runsFor(state, owner), sent: () => dictation.sent(owner) }
}

/**
 * Dictate in the composer of the draft of `owner`, which the chat controller
 * or the New workspace form of the draft gives. The composer shows the
 * draft while it mounts with this owner. The text goes into `field` at its
 * caret. A computer gives the field the focus, and a phone keeps its
 * keyboard closed.
 */
export function useComposerDictation(options: {
  owner: DictationOwner
  field: RefObject<FieldHandle | null>
  /** Whether the field takes input now. Dictate is off while it takes none. */
  editable: boolean
}): ComposerDictation {
  const dictation = useContext(DictationContext)
  const state = useDictationState(dictation)
  const latest = useLatest({ ...options, phone: useTouch() })
  const { owner, field } = options
  useEffect(
    () =>
      dictation.show({
        owner,
        insert: (text) =>
          field.current?.insertText(text, !latest.current.phone) ?? false,
      }),
    [dictation, owner, field, latest],
  )
  const mine = state.kind !== 'idle' && state.owner === owner
  const control: ComposerDictation['control'] =
    mine && state.kind === 'recording'
      ? { kind: 'recording', seconds: state.seconds }
      : mine && state.kind === 'transcribing'
        ? { kind: 'transcribing' }
        : {
            kind: 'dictate',
            off: !options.editable || (busy(state) && !mine),
          }
  return {
    shows: dictation.available(),
    control,
    runs: runsFor(state, owner),
    problem: mine && state.kind === 'notice' ? state.problem : null,
    press: () => {
      if (latest.current.editable) dictation.start(owner)
    },
    stop: () => dictation.stop(owner),
    discard: () => dictation.discard(owner),
    retry: () => dictation.retry(owner),
    sent: () => dictation.sent(owner),
    escape: () => {
      const now = dictation.get()
      if (now.kind !== 'recording' && now.kind !== 'starting') return false
      if (now.owner !== owner) return false
      dictation.discard(owner)
      return true
    },
  }
}
