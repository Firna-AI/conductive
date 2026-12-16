import { defineScreen } from '@mokly/mokly'
import {
  CreateOrgScreen,
  createOrgSchema,
} from '../../../../../screens/CreateOrgScreen'

export const createOrgNoAccess = defineScreen({
  title: 'First org, no repository reachable',
  description:
    'The first org of Get started has its name, but the GitHub App reaches no repository of the user, for example because the install chose none. The list says to give the GitHub App access to a repository, and Manage access opens the page of the GitHub App. Create org is off.',
  relatedDocs: [],
  propSchema: createOrgSchema,
  props: { kind: 'first', repositories: 'unreachable', account: 'hidden' },
  render: (props, context) => (
    <CreateOrgScreen state={props} viewport={context.viewport} />
  ),
})
