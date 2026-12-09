import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatTablesLineBreak = defineScreen({
  title: 'Line breaks in cells',
  description:
    'The agent compares the two address providers in a table. Some cells hold two lines, where the agent wrote a line-break tag: <br>, <br/>, or <br />. Agents write these tags, because a row of a Markdown table cannot hold a line break. Each tag draws a line break in its cell, and each row is as high as its highest cell. Each cell stands at the top of its row, so "Places proxy" and "One more hop for each lookup" stay level with the first line of "Runs on the server". The Markdown preview of a file draws the same line breaks, as app/files/markdown shows.',
  relatedDocs: [
    'docs/protocol/chat-tables.md',
    'docs/protocol/chat-markdown.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'table-line-breaks',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
