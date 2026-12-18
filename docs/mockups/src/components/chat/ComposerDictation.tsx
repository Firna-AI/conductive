import { useTouch } from '../../../../../src/ui/components/common/touch'
import { defined } from '../../defined'
import {
  dictateButton,
  discardRecordingButton,
  stopRecordingButton,
} from '../../entries/components/chat/Dictate.mockup'
import { recordingLimitSeconds } from '../../fixtures/dictation'
import { ScreenLink } from '../common/ScreenLink'
import { SendButton } from './ComposerButtons'

/**
 * Dictate in the bar of a composer, as the mockups draw it: at rest, a
 * recording with its time so far, or the recording that turns into text.
 * `to` is the screen that a press of Dictate or of Stop leads to, and
 * `discardTo` the screen that × leads to.
 */
export type ComposerDictation =
  | { state: 'idle'; to?: string }
  | { state: 'recording'; seconds: number; to?: string; discardTo?: string }
  | { state: 'transcribing' }

/**
 * Dictate, or × and Stop while a recording runs, or Dictate with a spinner
 * while the recording turns into text. Stop keeps the place of Dictate, so
 * a second press at the same place stops the recording.
 */
export function DictationControl(props: { dictation: ComposerDictation }) {
  const { dictation } = props
  if (dictation.state === 'transcribing') {
    return <dictateButton.Component busy moklyInstance="dictate" />
  }
  if (dictation.state === 'idle') {
    return (
      <dictateButton.Component
        moklyInstance="dictate"
        {...defined({ to: dictation.to })}
      />
    )
  }
  return (
    <>
      <discardRecordingButton.Component
        moklyInstance="discard-recording"
        {...defined({ to: dictation.discardTo })}
      />
      <stopRecordingButton.Component
        limitSeconds={recordingLimitSeconds}
        moklyInstance="stop-recording"
        seconds={dictation.seconds}
        {...defined({ to: dictation.to })}
      />
    </>
  )
}

/**
 * The end of the bar of a composer: Dictate, then Send. Send waits while a
 * recording or its transcription runs, as it waits for uploads. On a phone,
 * Dictate takes the place of Send while the draft is empty, because the
 * bar of a small phone has no room for both beside the model and a login
 * label. A recording and its transcription keep that place until the text
 * goes in, and then Send shows. A composer without `dictation` shows Send
 * alone.
 */
export function ComposerEnd(props: {
  dictation?: ComposerDictation
  draft: string
  /** The draft has no text and no files. */
  empty: boolean
  /** Send is off for another cause, such as a file that uploads. */
  off: boolean
  /** The screen that Send leads to, when the mockups draw it. */
  sendTo?: string
}) {
  const phone = useTouch()
  const { dictation } = props
  const runs = dictation !== undefined && dictation.state !== 'idle'
  const off = props.off || runs
  const send =
    props.sendTo && !off ? (
      <ScreenLink asChild to={props.sendTo}>
        <SendButton draft={props.draft} />
      </ScreenLink>
    ) : (
      <SendButton blocked={off} draft={props.draft} />
    )
  if (dictation === undefined) return send
  const control = <DictationControl dictation={dictation} />
  if (phone) return runs || props.empty ? control : send
  return (
    <>
      {control}
      {send}
    </>
  )
}
