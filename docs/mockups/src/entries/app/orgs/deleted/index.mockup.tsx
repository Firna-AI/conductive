import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const deletedOrg = defineScreen({
  title: 'Deleted org',
  description:
    'Acme after an admin deleted it: its cloud computers are stopped, and its members cannot open it. The rail leaves it out, so this page opens only from its address, such as an old link. The page names the date when everything is deleted, with Restore Acme. The page keeps Restore, as Account settings do, so an old link to the org is not a dead end.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'deleted', menu: 'none', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
