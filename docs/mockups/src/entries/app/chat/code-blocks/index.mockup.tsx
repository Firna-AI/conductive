import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatCodeBlocks = defineScreen({
  title: 'Code blocks in replies',
  description:
    'Cal asked how the guide of the places API keeps the token of a session. The agent answers with the example of the guide in a code block with the fence label rust. The block shows the colours of a Rust file tab: its keywords, types, string, and number have their code colours, and its comments are in italics. So the same code looks the same in a reply and in a file tab. The requests of a session under it are in a code block without a label, so they stay plain text. The app does not guess the language of a block, because wrong colours are worse than none. No block shows the name of its language, and each block keeps its text as the agent wrote it. On a phone, each block has its Copy code button in its top corner.',
  relatedDocs: ['docs/protocol/chat-markdown.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'code-blocks' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
