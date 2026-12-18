import type { ReactElement, ReactNode } from 'react'
import { Button } from '@firna/ui/button'
import { Mic, Square, X } from 'lucide-react'
import actions from '../common/actions.module.css'
import { actionStyle } from '../common/outlineTone'
import { useControlSizes } from '../common/touch'
import { dictationCopy, recordingTime } from './dictationCopy'
import styles from './Dictate.module.css'

/**
 * Makes a button of dictation a link. A view of the mockups runs no script,
 * so a link to the screen that a press leads to takes the place of the
 * press. The app gives none.
 */
export type ButtonLink = (button: ReactElement) => ReactNode

/** A button with its tooltip, which draws no box, so the bar keeps its layout. */
function WithTip(props: {
  tip: string
  button: ReactElement
  link: ButtonLink | undefined
}) {
  return (
    <span className={styles.tip} title={props.tip}>
      {props.link ? props.link(props.button) : props.button}
    </span>
  )
}

/**
 * Dictate, in the bar of a composer just before Send, or in the place of
 * Send on a phone while the draft is empty: a press starts a recording of
 * the voice of the member. While the recording turns into text, `busy`
 * puts a spinner in the place of its icon, and a press does nothing. It is
 * off while the field takes no input, or while another dictation of the tab
 * runs. Its tooltip and its spoken name say what it does.
 */
export function DictateButton(props: {
  busy?: boolean
  disabled?: boolean
  onPress: () => void
  link?: ButtonLink
}) {
  const control = useControlSizes()
  const label = props.busy ? dictationCopy.transcribing : dictationCopy.dictate
  const button = (
    <Button
      accessibilityLabel={label}
      boxSize={control.height}
      busy={props.busy}
      disabled={props.disabled}
      iconNode={<Mic className={actions.icon} size={15} />}
      onPress={props.onPress}
      shape="square"
      size="sm"
      tone="plain"
    />
  )
  return <WithTip button={button} link={props.link} tip={label} />
}

/**
 * Stop, in the place of Dictate while a recording runs. It shows a filled
 * square and the time of the recording, such as "0:12", in rose, and in the
 * last 20 seconds before the cap the time that is left, such as "0:15
 * left". The time keeps its width as it counts. A press stops the recording
 * and sends it to be turned into text.
 */
export function StopRecordingButton(props: {
  /** The length of the recording so far. */
  seconds: number
  /** The cap of a recording, at which the recording stops by itself. */
  limitSeconds: number
  onPress: () => void
  link?: ButtonLink
}) {
  const control = useControlSizes()
  const time = recordingTime(props.seconds, props.limitSeconds)
  const button = (
    <Button
      accessibilityLabel={`${dictationCopy.stop}, ${time}`}
      iconNode={
        <Square className={styles.stopIcon} fill="currentColor" size={10} />
      }
      labelStyle={{
        fontSize: control.labelSize,
        fontVariant: ['tabular-nums'],
        fontWeight: control.labelWeight,
        lineHeight: control.labelSize + 4,
      }}
      numberOfLines={1}
      onPress={props.onPress}
      size="sm"
      style={actionStyle(control.height, false)}
      tone="danger"
    >
      {time}
    </Button>
  )
  return <WithTip button={button} link={props.link} tip={dictationCopy.stop} />
}

/**
 * ×, just before Stop while a recording runs, and in a notice that keeps a
 * recording: a press drops the recording, and nothing is sent. Escape in
 * the message field does the same while the recording runs.
 */
export function DiscardRecordingButton(props: {
  onPress: () => void
  link?: ButtonLink
}) {
  const control = useControlSizes()
  const button = (
    <Button
      accessibilityLabel={dictationCopy.discard}
      boxSize={control.height}
      iconNode={<X className={actions.icon} size={15} />}
      onPress={props.onPress}
      shape="square"
      size="sm"
      tone="plain"
    />
  )
  return (
    <WithTip button={button} link={props.link} tip={dictationCopy.discard} />
  )
}
