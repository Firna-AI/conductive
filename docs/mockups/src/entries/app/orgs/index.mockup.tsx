import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../screens/WorkspaceListScreen'

export const orgs = defineScreen({
  title: 'Orgs',
  description:
    'On a phone, the org name at the top of the list opens the org switcher: every org, Create org, and the account. On desktop the rail is the switcher. The account sits at the bottom of the rail and of the switcher, because the GitHub sign-in, the GitHub App, and the agents belong to every org. When the pointer or the focus is on an org, the rail shows its name and the key that opens it, as small key chips: Futex is the second org, so its hint shows ⌃2. The hint shows the key that works where the page runs, here a Chrome tab on a Mac, so Windows shows Alt+2. The switcher of a phone shows no keys. Each person puts the orgs in their own order, as app/orgs/reorder shows.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'orgs', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
