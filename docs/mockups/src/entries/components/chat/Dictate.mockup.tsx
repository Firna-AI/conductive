import { defineComponent } from '@mokly/mokly'
import {
  DictateButton,
  DiscardRecordingButton,
  StopRecordingButton,
  type ButtonLink,
} from '../../../../../../src/ui/components/chat/Dictate'
import { noop } from '../../../../../../src/ui/noop'
import { ScreenLink } from '../../../components/common/ScreenLink'
import {
  endingSeconds,
  recordingLimitSeconds,
  recordingSeconds,
} from '../../../fixtures/dictation'

/** The screen that a press of a button leads to, when the mockups draw it. */
const toSchema = { type: 'string', minLength: 1 } as const

/**
 * The link of a button to the screen `to`. A callback is not data, so a
 * registered button takes the screen, and its adapter builds the link. A
 * button without a screen leads nowhere.
 */
function linkTo(to: string | undefined): ButtonLink | undefined {
  if (to === undefined) return undefined
  return (button) => (
    <ScreenLink asChild to={to}>
      {button}
    </ScreenLink>
  )
}

/**
 * Dictate in the bar of a composer, registered with Mokly. Its pages show
 * the button, its spinner while a recording turns into text, and the button
 * off.
 */
export const dictateButton = defineComponent({
  slug: 'dictate-button',
  title: 'Dictate button',
  description:
    'Dictate, just before Send in the bar of a composer, or in the place of Send on a phone while the draft is empty: a microphone icon, whose tooltip and spoken name are "Dictate a message". A press starts a recording. Its own page shows the button at rest.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      /** The recording turns into text: a spinner, and a press does nothing. */
      busy: { type: 'boolean' },
      /** The field takes no input, or another dictation of the tab runs. */
      disabled: { type: 'boolean' },
      to: toSchema,
    },
  } as const,
  props: {},
  render: (props) => (
    <DictateButton
      busy={props.busy}
      disabled={props.disabled}
      link={linkTo(props.to)}
      onPress={noop}
    />
  ),
  variants: [
    {
      slug: 'busy',
      title: 'Turning into text',
      description:
        'After Stop, a spinner takes the place of the icon while the recording turns into text, and a press does nothing.',
      props: { busy: true },
    },
    {
      slug: 'off',
      title: 'Off',
      description:
        'Dictate is off while the field takes no input, such as while a new workspace is created, as a drop of files is. It is off too in every other composer of the tab while a recording or its transcription runs, because a tab sends one recording at a time.',
      props: { disabled: true },
    },
  ],
})

/**
 * Stop of a recording, registered with Mokly. Its pages show the time of a
 * recording and the time that is left before the cap.
 */
export const stopRecordingButton = defineComponent({
  slug: 'stop-recording-button',
  title: 'Stop recording button',
  description:
    'Stop, in the place of Dictate while a recording runs: a filled square and the time of the recording in rose, so it does not look like Stop of a turn. A press stops the recording and sends it to be turned into text. Its own page shows a recording at 0:12.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['seconds', 'limitSeconds'],
    properties: {
      /** The length of the recording so far. */
      seconds: { type: 'integer', minimum: 0 },
      /** The cap of a recording, at which it stops by itself. */
      limitSeconds: { type: 'integer', minimum: 1 },
      to: toSchema,
    },
  } as const,
  props: { seconds: recordingSeconds, limitSeconds: recordingLimitSeconds },
  render: (props) => (
    <StopRecordingButton
      limitSeconds={props.limitSeconds}
      link={linkTo(props.to)}
      onPress={noop}
      seconds={props.seconds}
    />
  ),
  variants: [
    {
      slug: 'time-left',
      title: 'Time left',
      description:
        'In the last 20 seconds before the cap of five minutes, the time that is left, here 15 seconds.',
      props: { seconds: endingSeconds },
    },
  ],
})

/** × of a recording, registered with Mokly. */
export const discardRecordingButton = defineComponent({
  slug: 'discard-recording-button',
  title: 'Discard recording button',
  description:
    '×, just before Stop while a recording runs, and in a notice that keeps a recording. A press drops the recording, and nothing is sent. Its tooltip and spoken name are "Discard recording".',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    properties: { to: toSchema },
  } as const,
  props: {},
  render: (props) => (
    <DiscardRecordingButton link={linkTo(props.to)} onPress={noop} />
  ),
})
