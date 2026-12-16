import { defineScreen } from '@mokly/mokly'
import {
  OperatorProvidersScreen,
  operatorProvidersSchema,
} from '../../../../../screens/OperatorProvidersScreen'

export const operatorProvidersSaved = defineScreen({
  title: 'Weights saved',
  description:
    'After Save weights, the slider keeps the new weights, and a line under it says when and by which operator they changed. Save weights is off again.',
  relatedDocs: [],
  propSchema: operatorProvidersSchema,
  props: { weights: 'saved', accounts: 'both', signUps: 'open' },
  render: (props, context) => (
    <OperatorProvidersScreen state={props} viewport={context.viewport} />
  ),
})
