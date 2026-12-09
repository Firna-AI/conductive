import { defineScreen } from '@mokly/mokly'
import {
  CreateOrgScreen,
  createOrgSchema,
} from '../../../../../screens/CreateOrgScreen'

export const createOrgOperator = defineScreen({
  title: 'Create org as an operator',
  description:
    'Create org for an operator, the person who runs the app for everyone. Under the repositories, Provider account chooses the account that the new org runs on: By weights, the default, leaves it to the weights of the Providers tab, and boat and e2b name an account by its ID. By weights is the default, so an operator who leaves it gets the same draw as everyone else. The hint says that only operators see the choice, and that an operator can switch the account later, on the page of the org. The Worker ignores the choice from anyone else, so a person who is not an operator cannot pick a provider. Create org in the rail and in the org switcher of an operator opens this page. The saved states have e2b chosen for a test org, and the first org of an operator in Get started.',
  relatedDocs: [],
  propSchema: createOrgSchema,
  props: { kind: 'another', repositories: 'chosen', account: 'weights' },
  render: (props, context) => (
    <CreateOrgScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'e2b',
      title: 'e2b chosen',
      description:
        'The operator chooses e2b for Acme Labs, a test org. Create org makes Acme Labs on e2b, and the Orgs tab of the operator then lists it there.',
      props: { account: 'e2b' },
    },
    {
      slug: 'first',
      title: 'First org of an operator',
      description:
        'The first org of an operator, from the second step of Get started, with the same choice under the repositories. Create org and Cancel both return to Get started.',
      props: { kind: 'first', account: 'weights' },
    },
  ],
})
