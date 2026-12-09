import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../screens/WorkspaceListScreen'

export const sections = defineScreen({
  title: 'Sections',
  description:
    'The menu of a section, open from its button with three dots: New workspace, Rename section, Move section up, Move section down, New section, and Delete section. New workspace creates the workspace in this section. New section opens a dialog for the name, and puts the new section directly below this one. The first section has no Move section up, and the last has no Move section down. Each member of the org sees the same order of the sections. Delete section moves the workspaces of the section to General, so no workspace gets lost. On a phone the menu opens as a sheet.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'section', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'drag',
      title: 'Drag a workspace',
      description:
        'A workspace moves to another section by drag and drop. The row lifts under the pointer, a faint copy stays where it was, and a line shows where it lands, here between two rows of General. On a phone a long press lifts the row.',
      props: { menu: 'drag' },
    },
    {
      slug: 'drag-section',
      title: 'Drag a section',
      description:
        'A section moves to another place in the list by a drag of its header. The header lifts under the pointer with the count of its workspaces, the section stays faint in its place, and a line shows where it lands, here Infra between General and Checkout. A click with no drag still collapses the section. On a phone a long press lifts the header.',
      props: { menu: 'drag-section' },
    },
  ],
})
