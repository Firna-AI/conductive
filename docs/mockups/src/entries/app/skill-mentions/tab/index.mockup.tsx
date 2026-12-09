import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const skillTab = defineScreen({
  title: 'Skill tab',
  description:
    'Cal pressed the skill chip plans in the sent message of Address autocomplete. The skill opens in the temporary tab, at the end of the row. The title of the tab is the name of the skill, in italics, after the skill icon. The header shows the skill icon and the name in a quiet chip, then "Claude skill", because the skill is of the Claude agent. Two agents can hold skills with one name and different texts, so the header names the agent. The description of the skill follows under that line, muted, in at most three lines. The switch between Preview and Source ends the first line. Preview shows the Markdown body of the SKILL.md that the agent reads, without its front matter, with the look of the preview of a Markdown file. The app asks for the skill by its agent and its name, so no path leaves the cloud computer. The Worker hides each secret value in the text before the browser gets it. The header has no Copy and no Download, because the tab is for reading the skill. On a phone, the skill opens as a page of the Files tab, which leads back to All files, as a file does. The child pages show the Source view, the temporary tab with a keep and its menu, the notices in place of the text, and the wait while the open starts a stopped cloud computer.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'skill-answer',
    focus: 'files',
    tab: 'skill',
    temporary: 'opened',
  },
  useCasePaths: ['user-flows/use-a-skill'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
