import { defineScreen } from '@mokly/mokly'
import {
  CreateOrgScreen,
  createOrgSchema,
} from '../../../../screens/CreateOrgScreen'

export const createOrg = defineScreen({
  title: 'Create org',
  description:
    'Create org beside the orgs that the user has: the name, the initials, and the repositories of Acme Labs, chosen from those that the GitHub App can reach. A person who is not an operator sees no provider account. The page stands without the rail, because the new org has nothing to show yet. Every org shares GitHub and the agents, so the page asks only for what the org owns. Create org needs at least one repository, because every new org starts its first build at create. The child pages have the first org of Get started, the first org with no repository chosen or reachable, and Create org of an operator, with the account choice.',
  relatedDocs: [],
  propSchema: createOrgSchema,
  props: { kind: 'another', repositories: 'chosen', account: 'hidden' },
  useCasePaths: ['user-flows/create-org'],
  render: (props, context) => (
    <CreateOrgScreen state={props} viewport={context.viewport} />
  ),
})
