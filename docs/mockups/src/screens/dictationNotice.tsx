import { dictationCopy } from '../../../../src/ui/components/chat/dictationCopy'
import { useMacApp } from '../../../../src/ui/components/mac/MacApp'
import { Linked } from '../components/common/ScreenLink'
import { dictationPaths } from '../dictationPaths'
import { discardRecordingButton } from '../entries/components/chat/Dictate.mockup'
import { actionButton } from '../entries/components/common/actions.mockup'
import { notice } from '../entries/components/common/Notice.mockup'
import styles from '../../../../src/ui/components/chat/Dictate.module.css'
import type { DictationProblem } from './dictationState'

/**
 * The actions of a notice that keeps the recording: Try again, which sends
 * the recording again, and ×, which drops it.
 */
function KeptRecordingActions() {
  return (
    <span className={styles.noticeActions}>
      <Linked to={dictationPaths.chat.transcribing}>
        <actionButton.Component
          icon="rotate-cw"
          moklyInstance="dictation-try-again"
        >
          {dictationCopy.tryAgain}
        </actionButton.Component>
      </Linked>
      <discardRecordingButton.Component
        moklyInstance="dictation-discard"
        to={dictationPaths.chat.idle}
      />
    </span>
  )
}

/**
 * The notice of a microphone that the browser or macOS blocks. It says
 * where to allow it: the site settings of the browser, or the Microphone
 * list of System Settings in the Mac app, where the change takes effect
 * after the app restarts. A press of Dictate asks again.
 */
function DeniedNotice() {
  const mac = useMacApp()
  return (
    <notice.Component
      body={mac ? dictationCopy.deniedMacBody : dictationCopy.deniedBrowserBody}
      icon="mic-off"
      moklyInstance="dictation-notice"
      title={dictationCopy.deniedTitle}
    />
  )
}

/**
 * The notice of dictation over the composer, until the next press of
 * Dictate, Try again, × of the notice, or a send. A failed transcription,
 * and another transcription of the member that still runs, keep the
 * recording, so their notices offer Try again and ×. A microphone that
 * could not start, a recording that the route refused for its size or its
 * type, and a recording with no speech in it keep nothing.
 */
export function DictationNotice(props: { problem: DictationProblem }) {
  switch (props.problem) {
    case 'denied':
      return <DeniedNotice />
    case 'unavailable':
      return (
        <notice.Component
          body={dictationCopy.unavailableBody}
          icon="mic-off"
          moklyInstance="dictation-notice"
          title={dictationCopy.unavailableTitle}
        />
      )
    case 'failed':
      return (
        <notice.Component
          action={<KeptRecordingActions />}
          icon="circle-alert"
          moklyInstance="dictation-notice"
          title={dictationCopy.failedTitle}
          tone="danger"
        />
      )
    case 'refused':
      return (
        <notice.Component
          icon="circle-alert"
          moklyInstance="dictation-notice"
          title={dictationCopy.failedTitle}
          tone="danger"
        />
      )
    case 'no-speech':
      return (
        <notice.Component
          body={dictationCopy.noSpeechBody}
          icon="audio-lines"
          moklyInstance="dictation-notice"
          title={dictationCopy.noSpeechTitle}
        />
      )
    case 'busy':
      return (
        <notice.Component
          action={<KeptRecordingActions />}
          icon="hourglass"
          moklyInstance="dictation-notice"
          title={dictationCopy.busyTitle}
        />
      )
  }
}
