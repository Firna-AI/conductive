import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/use-a-skill']

export const skillMentionChips = defineScreen({
  title: 'Skill chips',
  description:
    'Cal picked `plans` from the list and typed the rest of the message. The skill shows as a chip at the start of the text: the skill icon and the name, with a line between them. The title of the chip gives the description of the skill. A chip is one unit of the text, and Backspace removes it whole. The draft keeps `/plans`, so the chip stays right when the model changes before Send. A press on its name opens the skill in the temporary tab, as app/skill-mentions/tab shows. On a phone the chip ends with a ×, which removes it.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'skill-chip' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'pointer',
      title: 'Remove a skill chip',
      description:
        'The pointer is over the icon of the skill chip. A × takes the place of the icon, and a press on it removes the chip as one step of undo. The × takes no keyboard focus, because Backspace removes the chip from the keyboard. On a phone the chip keeps its icon and shows the × at the end.',
      props: { composer: 'skill-chip-pointer' },
    },
    {
      slug: 'name-pointer',
      title: 'Open from the message box',
      description:
        'The pointer is over the name of the skill chip. The name is underlined, as the name of a file chip is, and a press on it opens the skill in the temporary tab. The name opens, because the icon turns into the × under the pointer. The chip opens the skill of the agent of the chosen model, or of the other agent when that agent has no such skill. The press takes no focus, so the caret stays in the text, and the chip stays one unit of the text. On a phone a tap on the name opens the skill as a page of the Files tab, and the × at the end still removes the chip.',
      props: { composer: 'skill-chip-name' },
    },
    {
      slug: 'sent',
      title: 'Sent',
      description:
        'Cal sent the message. It shows the skill chip at its place, without a ×. Only a `/` text that names a skill of the current list becomes a chip, and text in code stays code. The agent ran the skill and wrote a plan. The answer of the agent keeps its text as it is. A press on the chip opens the skill in the temporary tab, as app/skill-mentions/tab shows.',
      props: { conversation: 'skill-answer', composer: 'empty' },
      useCasePaths: flow,
    },
    {
      slug: 'sent-pointer',
      title: 'Open from a sent message',
      description:
        'The pointer is over the skill chip of the sent message. The chip takes the fill of a hover, as each chip that opens a page does, and its title gives the description of the skill. A press opens the skill in the temporary tab, as app/skill-mentions/tab shows. The chip opens the skill of the agent that ran the message, or of the other agent when that agent has no such skill. On a phone a tap opens the skill as a page of the Files tab.',
      props: { conversation: 'skill-answer-pointer', composer: 'empty' },
      useCasePaths: flow,
    },
  ],
})
