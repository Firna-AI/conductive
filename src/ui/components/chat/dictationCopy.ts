import { productName } from '../../../shared/brand'

/**
 * The words of dictation in a composer: Dictate, the recording with its
 * time, Stop, and ×, the transcription, and the notices over the composer.
 * The app and the mockups share them. No word names the speech model or the
 * company that runs it.
 */
export const dictationCopy = {
  /** The tooltip and the spoken name of Dictate. */
  dictate: 'Dictate a message',
  /**
   * The tooltip and the spoken name of Dictate while its recording turns
   * into text. A spinner takes the place of its icon, and a press does
   * nothing.
   */
  transcribing: 'Turning your speech into text',
  /** The tooltip of Stop, and the start of its spoken name. */
  stop: 'Stop recording',
  /** The tooltip and the spoken name of ×, which drops the recording. */
  discard: 'Discard recording',
  /** The title of the notice when the browser or macOS blocks the microphone. */
  deniedTitle: 'The microphone is blocked',
  /** The body of that notice in a browser. */
  deniedBrowserBody:
    'Allow it in the site settings of your browser, then dictate again.',
  /**
   * The body of that notice in the Mac app. macOS gives the app a change of
   * the setting only when the app starts again.
   */
  deniedMacBody: `Allow ${productName} in System Settings › Privacy & Security › Microphone. The change takes effect after ${productName} restarts.`,
  /**
   * The title of the notice when the microphone could not start for a cause
   * other than a block, such as no microphone or one that is in use.
   */
  unavailableTitle: 'The microphone could not start',
  unavailableBody:
    'Check that a microphone is connected and not in use, then dictate again.',
  /**
   * The title of the notice of a transcription that failed. The tab keeps
   * the recording, so Try again sends it again, and × drops it.
   */
  failedTitle: "The recording wasn't turned into text",
  /** The title of the notice of a recording with no words in it. */
  noSpeechTitle: 'No speech was heard',
  noSpeechBody: 'Check the microphone, then dictate again.',
  /**
   * The title of the notice when another transcription of the member still
   * runs, such as in another tab (dictation decision 4 D). The tab keeps the
   * recording, as after a failure.
   */
  busyTitle: 'Another dictation is still being turned into text',
  /** The action of a notice that keeps the recording, which sends it again. */
  tryAgain: 'Try again',
} as const

/** A count of seconds as minutes and seconds, such as "0:12" or "4:05". */
function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const rest = String(whole % 60).padStart(2, '0')
  return `${Math.floor(whole / 60)}:${rest}`
}

/**
 * The time on Stop: the length of the recording so far, such as "0:12". In
 * the last 20 seconds before the cap of `limitSeconds`, the time that is
 * left, such as "0:15 left".
 */
export function recordingTime(seconds: number, limitSeconds: number): string {
  const left = limitSeconds - seconds
  return left <= 20 ? `${clock(left)} left` : clock(seconds)
}
