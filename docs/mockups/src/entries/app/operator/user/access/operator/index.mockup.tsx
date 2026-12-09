import { defineScreen } from '@mokly/mokly'
import {
  OperatorUserScreen,
  operatorUserSchema,
} from '../../../../../../screens/OperatorUserScreen'

export const operatorUserAccessOperator = defineScreen({
  title: 'Operator',
  description:
    '@ellie-w came in as an operator: the sign-in gives app access to each user in the operator list of the Worker, because an operator must reach the waitlist, also with a new account.',
  relatedDocs: [],
  propSchema: operatorUserSchema,
  props: { page: 'operator', dialog: 'none' },
  render: (props, context) => (
    <OperatorUserScreen state={props} viewport={context.viewport} />
  ),
})
