import { defineScreen } from '@mokly/mokly'
import {
  CreateOrgScreen,
  createOrgSchema,
} from '../../../../../screens/CreateOrgScreen'

export const createOrgNoRepository = defineScreen({
  title: 'First org, no repository chosen',
  description:
    'The first org of Get started has its name, and the GitHub App reaches the 3 repositories of firna, but none is chosen yet. Create org is off. The hint under Repositories says to add at least one. The hint shows in every state, so the page needs no error when the user tries.',
  relatedDocs: [],
  propSchema: createOrgSchema,
  props: { kind: 'first', repositories: 'none', account: 'hidden' },
  render: (props, context) => (
    <CreateOrgScreen state={props} viewport={context.viewport} />
  ),
})
