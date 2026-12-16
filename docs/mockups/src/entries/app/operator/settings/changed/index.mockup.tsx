import { defineScreen } from '@mokly/mokly'
import {
  OperatorSettingsScreen,
  operatorSettingsSchema,
} from '../../../../../screens/OperatorSettingsScreen'

export const operatorSettingsChanged = defineScreen({
  title: 'Stop time changed',
  description:
    'The operator picked 1 hour. Save stop time is on. Nothing changes until the operator saves.',
  relatedDocs: [],
  propSchema: operatorSettingsSchema,
  props: { stopTime: 'changed', signUps: 'open' },
  render: (props, context) => (
    <OperatorSettingsScreen state={props} viewport={context.viewport} />
  ),
})
