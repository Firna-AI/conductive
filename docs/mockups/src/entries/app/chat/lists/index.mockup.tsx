import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatLists = defineScreen({
  title: 'Lists in replies',
  description:
    'The agent answers with a numbered list of two choices. Under each choice, the agent indented its lettered options, so they show as a bulleted list inside the item of the choice, under its text. The numbers count from the first item, and both kinds of list have the same indent. The variants show the work of a turn, and task lists in an answer and in the work of a turn.',
  relatedDocs: ['docs/protocol/chat-markdown.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'nested-lists' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'work',
      title: 'In the work of a turn',
      description:
        'The user opened the folded work of a finished turn, and its last message. The message holds a numbered plan with steps under each item. The open line shows each list under the text of its item, as an answer does, so a plan reads the same in both places, and the closed line shows the plan as one line of text.',
      props: { conversation: 'nested-lists-in-work', fold: 'open-message' },
    },
    {
      slug: 'tasks',
      title: 'Task lists',
      description:
        'Cal asked the agent to make the two changes of the review of Priya and push them. The answer lists the work as a task list, where the agent wrote - [x] and - [ ]. Each task has a fixed check box in the place of its bullet: checked for the two changes that the agent pushed, and empty for the approval of Priya. The approval has a note in a list under it, and its box stays on the line of its words. A press on a box changes nothing, because the text of the agent is the record. A checked box has the ink fill, so it reads well in both colour schemes. The Markdown preview of a file draws the same boxes, as app/files/markdown shows.',
      props: { conversation: 'task-lists' },
    },
    {
      slug: 'tasks-work',
      title: 'Task lists in the work of a turn',
      description:
        'The user opened the folded work of the same turn, and its last message. The first two messages are closed, so each stays one line, with each box before the words of its task: two empty boxes, then a checked box and an empty box. So the state of each task stays in view. The open message shows its task list as an answer does, with a box in the place of each bullet: two changes checked, and the push still empty.',
      props: { conversation: 'task-lists', fold: 'open-message' },
    },
  ],
})
