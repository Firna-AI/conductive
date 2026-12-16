import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatHeadings = defineScreen({
  title: 'Headings in replies',
  description:
    'The agent answers with a review that ends with two choices. Each heading shows at the level that the agent wrote: the title at level 1 with a line under it, Needs your answer at level 2, a heading for each choice at level 3, and How I checked at level 4. Each heading is a real heading of its level, so a screen reader can move from section to section. Each level has its own size, a step larger than the next level, so each heading stands out from the bold labels of the fields under it. The Markdown preview of a file has the same headings. A heading stands a little further from the block above it than two paragraphs do, and a larger heading stands a little further than a smaller one.',
  relatedDocs: ['docs/protocol/chat-markdown.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'headings' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'work',
      title: 'In the work of a turn',
      description:
        'The user opened the folded work of a finished turn, and its last message. The first message is closed, and its line starts with the text of its heading, Plan, in the weight of a heading, so the words after it read as new text. The open message shows its heading, Test results, on its own line in the weight of a heading, between its first paragraph and its list. A heading in the work keeps the size of the text of its line, so the work stays quieter than the answer.',
      props: { conversation: 'headings-in-work', fold: 'open-message' },
    },
  ],
})
