import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatTablesShortRow = defineScreen({
  title: 'Short row',
  description:
    'The last row of the table has two cells under a header of four, because the bundle runs on the server. Its last cell spans the missing columns, so the row keeps its lines. Its text starts where its own column starts, so the text never stands under a column that it does not belong to. The three number columns align to the right.',
  relatedDocs: [
    'docs/protocol/chat-tables.md',
    'docs/protocol/chat-markdown.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'table-short-row',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
