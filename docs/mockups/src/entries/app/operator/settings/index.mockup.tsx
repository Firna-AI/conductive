import { defineScreen } from '@mokly/mokly'
import {
  OperatorSettingsScreen,
  operatorSettingsSchema,
} from '../../../../screens/OperatorSettingsScreen'

export const operatorSettings = defineScreen({
  title: 'Settings',
  description:
    'The Settings tab holds the settings of the app that hold for every org. Its Stop time box sets the time after which a cloud computer stops without user activity, unless an agent turn runs. The choices are 15 min, 30 min, 1 hour, 1.5 hours, and 2 hours. The default is 30 min. The list is fixed, so no typo can keep idle cloud computers running for hours. Save stop time stays off until the operator picks another time. A stop time that no operator changed has no line of the last change. A running cloud computer takes a new time at its next activity, or when its current time ends. The child pages show a changed time, a saved time, and a failed save.',
  relatedDocs: [],
  propSchema: operatorSettingsSchema,
  props: { stopTime: 'default', signUps: 'open' },
  render: (props, context) => (
    <OperatorSettingsScreen state={props} viewport={context.viewport} />
  ),
})
