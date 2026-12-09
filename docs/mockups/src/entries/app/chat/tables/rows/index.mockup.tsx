import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatTablesRows = defineScreen({
  title: 'After the table appears',
  description:
    'The separator row arrived, so the text became a table. It shows the rows that have arrived, and the row that the agent writes grows in its cells. Each update draws the table again from the text so far, so a tab that opens later shows the same table. The finished reply shows the same table, as the first screen of this page does.',
  relatedDocs: [
    'docs/protocol/chat-tables.md',
    'docs/protocol/chat-markdown.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'table-rows',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
