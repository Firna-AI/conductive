import { defineScreen } from '@mokly/mokly'
import {
  OperatorProvidersScreen,
  operatorProvidersSchema,
} from '../../../../screens/OperatorProvidersScreen'

export const operatorProviders = defineScreen({
  title: 'Providers',
  description:
    'The Providers tab sets the weights that give each new org its provider account, with one slider between boat and e2b. Each end names its account by its ID and gives its share, and the two shares add up to 100%. The default gives boat 100%. Save weights stays off until the slider moves. Under the weights, Orgs by account counts the orgs on each account, deleted orgs included, so the counts add up to the orgs of the Overview. A change of the weights moves no org, so these counts show where the orgs run. Here 1 org runs on e2b: Acme Labs, the test org that the operator created there. The child pages have the weights moved, saved, and not saved, one account, and three accounts with a field for each.',
  relatedDocs: [],
  propSchema: operatorProvidersSchema,
  props: { weights: 'default', accounts: 'both', signUps: 'open' },
  render: (props, context) => (
    <OperatorProvidersScreen state={props} viewport={context.viewport} />
  ),
})
