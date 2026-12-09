import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const subWorkspacesArchivedParent = defineScreen({
  title: 'Archived parent',
  description:
    'Cal archived Places API client, the middle row of the deepest tree, after its merge. Its row left the tree for the Archived group at the end of the list, the last archived first, and Cal opened the group. Rate limits and Rate limits: Load test still work, so they show under Address search API, the nearest row above them in their tree, and indent one step less than before. With no live row above them in their tree, they would go to the top level of the section. Suggestion list keeps its place. A Restore puts Places API client back under Address search API, with its sub-workspaces under it again. The Archived group stays flat, because an archived workspace does no work, so a live sub-workspace never shows in it. On a phone the Archived group is at the end of the list page.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: {
    list: 'workspaces',
    menu: 'none',
    palette: 'closed',
    subWorkspaces: 'archived-parent',
  },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
