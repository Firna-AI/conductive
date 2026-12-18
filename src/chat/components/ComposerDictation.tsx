import type { ReactNode } from 'react'
import {
  AudioLines,
  CircleAlert,
  Hourglass,
  MicOff,
  RotateCw,
} from 'lucide-react'
import { DICTATION_MAX_DURATION_MS } from '../../shared/transcriptions'
import {
  DictateButton,
  DiscardRecordingButton,
  StopRecordingButton,
} from '../../ui/components/chat/Dictate'
import styles from '../../ui/components/chat/Dictate.module.css'
import { dictationCopy } from '../../ui/components/chat/dictationCopy'
import { Notice } from '../../ui/components/common/Notice'
import { useTouch } from '../../ui/components/common/touch'
import { useMacApp } from '../../shell/mac/mac-app'
import type { ComposerDictation } from '../dictation/use-dictation'
import { ActionButton } from '../ui/actions'

/** The cap of a recording in seconds, which the time on Stop counts to. */
const limitSeconds = DICTATION_MAX_DURATION_MS / 1000

/**
 * Dictate, or × and Stop with the time while a recording runs, or Dictate
 * with a spinner while the recording turns into text. Stop keeps the place
 * of Dictate, so a second press at the same place stops the recording.
 */
export function DictationControl(props: { dictation: ComposerDictation }) {
  const { dictation } = props
  const { control } = dictation
  if (control.kind === 'recording') {
    return (
      <>
        <DiscardRecordingButton onPress={dictation.discard} />
        <StopRecordingButton
          limitSeconds={limitSeconds}
          onPress={dictation.stop}
          seconds={control.seconds}
        />
      </>
    )
  }
  return (
    <DictateButton
      busy={control.kind === 'transcribing'}
      disabled={control.kind === 'dictate' && control.off}
      onPress={dictation.press}
    />
  )
}

/**
 * The end of the bar of a composer: Dictate, then `send`. On a phone,
 * Dictate takes the place of Send while the draft has no text and no file,
 * because the bar of a small phone has no room for both beside the model
 * and a login label. A recording and its transcription keep that place
 * until the text goes in, and then Send shows. A browser that cannot
 * record shows `send` alone.
 */
export function ComposerEnd(props: {
  dictation: ComposerDictation
  /** The draft has no text and no file. */
  empty: boolean
  send: ReactNode
}) {
  const phone = useTouch()
  const { dictation } = props
  if (!dictation.shows) return props.send
  const control = <DictationControl dictation={dictation} />
  if (phone) return dictation.runs || props.empty ? control : props.send
  return (
    <>
      {control}
      {props.send}
    </>
  )
}

/** Try again and × of a notice that keeps the recording. */
function KeptRecording(props: { dictation: ComposerDictation }) {
  return (
    <span className={styles.noticeActions}>
      <ActionButton icon={RotateCw} onPress={props.dictation.retry}>
        {dictationCopy.tryAgain}
      </ActionButton>
      <DiscardRecordingButton onPress={props.dictation.discard} />
    </span>
  )
}

/**
 * The notice of a problem of dictation over the composer, as the notices
 * of attached files stand there, until the next press of Dictate, Try
 * again, its ×, or a send. A blocked microphone names where to allow it: the
 * site settings of the browser, or System Settings in the Mac app. A
 * microphone that could not start for another cause, such as no device or
 * a device in use, asks the member to check it. A failed transcription, and
 * one that meets another dictation of the member, keep the recording, so
 * their notices offer Try again and ×. A recording that the route refused
 * for its size or its type gives the failed notice with neither, because
 * the tab dropped it.
 */
export function DictationNotice(props: { dictation: ComposerDictation }) {
  const mac = useMacApp() !== null
  const { dictation } = props
  switch (dictation.problem) {
    case null:
      return null
    case 'denied':
      return (
        <Notice
          body={
            mac ? dictationCopy.deniedMacBody : dictationCopy.deniedBrowserBody
          }
          icon={MicOff}
          title={dictationCopy.deniedTitle}
        />
      )
    case 'unavailable':
      return (
        <Notice
          body={dictationCopy.unavailableBody}
          icon={MicOff}
          title={dictationCopy.unavailableTitle}
        />
      )
    case 'no-speech':
      return (
        <Notice
          body={dictationCopy.noSpeechBody}
          icon={AudioLines}
          title={dictationCopy.noSpeechTitle}
        />
      )
    case 'busy':
      return (
        <Notice
          action={<KeptRecording dictation={dictation} />}
          icon={Hourglass}
          title={dictationCopy.busyTitle}
        />
      )
    case 'failed':
    case 'refused':
      return (
        <Notice
          action={
            dictation.problem === 'failed' ? (
              <KeptRecording dictation={dictation} />
            ) : undefined
          }
          icon={CircleAlert}
          title={dictationCopy.failedTitle}
          tone="danger"
        />
      )
  }
}
