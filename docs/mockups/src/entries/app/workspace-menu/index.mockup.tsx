import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../screens/WorkspaceListScreen'

export const workspaceMenu = defineScreen({
  title: 'Workspace menu',
  description:
    'A right click on Apple Pay button opens its menu at the pointer: Move to section, Reassign to, Rename, Copy link, a line, then Archive. Copy link copies the link of the workspace, and a toast says “Link copied”. Every row offers Copy link, because it changes nothing. Shift+F10 or the Menu key on a focused row opens the same menu below the row. Move to section and Reassign to open their choices beside the menu. The row under the pointer keeps its hover, with Archive over its time. The menu opens no page, starts no cloud computer, and marks nothing as read. When another workspace is open, the menu still acts on the row that the user clicked. On a phone layout the same right click or menu key opens the menu as a sheet. A long press on a phone still lifts the row for a drag and opens no menu. No row has a button for the menu. The child pages show each action, and the menus of other people and other rows.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'workspace', palette: 'closed' },
  useCasePaths: ['user-flows/archive-from-list'],
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
