import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const skillTabNotices = defineScreen({
  title: 'Notices of the skill tab',
  description:
    'The read of the text runs. A spinner and "Opening the skill" take the place of the text. The header already shows the name and the agent, which the tab knows, and the description, from the list of skills that the workspace keeps. So it does not move when the text comes. The tab reads the text each time it shows, and again after each skills report while it shows, so a change of the skill shows without a reload. The saved states show the other notices: a skill that the list no longer holds, a text over the read limit, older cloud computer software, and a read that failed. A stopped cloud computer has its own page, app/skill-mentions/tab/stopped.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'skill-answer',
    focus: 'files',
    tab: 'skill-loading',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'gone',
      title: 'Removed or renamed',
      description:
        'The latest skills report no longer holds plans, such as after a rename of its folder. In place of the text, a notice says "This skill was removed or renamed", and asks the member to type / in a message to see the current skills. An old address of the skill gets the same notice, because the cloud computer reads a skill only by a name in the list. The header shows the name and the agent without a description, because the list no longer gives one. The tab keeps its title.',
      props: { tab: 'skill-gone' },
    },
    {
      slug: 'too-large',
      title: 'Too large',
      description:
        'The SKILL.md of plans grew over 1 MB after the latest read of the skills. In place of the text, a notice says "This skill is too large to show", and that skills up to 1 MB show here. The read of the skills on the cloud computer has the same limit, so the list holds such a skill only until its next read.',
      props: { tab: 'skill-too-large' },
    },
    {
      slug: 'older-software',
      title: 'Older cloud computer software',
      description:
        'The cloud computer runs older software, which cannot read a skill. When it connects, the software tells the app whether it can read a skill, so the notice shows at once. In place of the text, a notice says "Restart to open this skill", and that opening a skill needs newer cloud computer software. It asks the member to select Restart in the workspace header, and it has no button of its own.',
      props: { tab: 'skill-older-software' },
    },
    {
      slug: 'failed',
      title: 'Failed read',
      description:
        'The read of the text failed for a cause without a notice of its own: the cloud computer could not read the file, its connection dropped, or the server failed. In place of the text, a notice says "This skill didn\'t open", with Try again, which reads the text again. As for a file tab, no sentence follows the title, because the title names what failed and Try again recovers. The header keeps the name, the agent, and the description, because the list of skills still holds the skill.',
      props: { tab: 'skill-failed' },
    },
  ],
})
