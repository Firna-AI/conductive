import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const workspaceMenuMove = defineScreen({
  title: 'Move to section',
  description:
    'Move to section opens the sections of Acme beside the menu, with Checkout, the section of Apple Pay button, checked. Another section takes the workspace to its top, because a move from the menu has no place in that section. Checkout changes nothing. The collapsed Infra section is a choice too. On a phone the sheet shows the sections in place of the menu.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'workspace-move', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'general-only',
      title: 'Only General',
      description:
        'Acme after an admin deleted Checkout and Infra, which moved their workspaces to General. With one section, the menu of Apple Pay button has no Move to section: Reassign to, Rename, Copy link, a line, then Archive.',
      props: { list: 'general-only', menu: 'workspace' },
    },
  ],
})
