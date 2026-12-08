import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const skillMentionsGemini = defineScreen({
  title: 'A session on Gemini',
  description:
    'This session of Checkout address autocomplete runs Antigravity on Gemini 4 Neon High, and Cal typed `/`. The list shows the skills that Antigravity loads, in the order of their names, as for Claude: the skills of the repository, then the org skills. The picker shows Gemini 4 Neon High. A pick puts the skill chip into the text, as app/skill-mentions/chips shows.',
  rationale:
    'The plan of the skill list: the rows follow the agent of the chosen model, because a skill of another agent does nothing in this message. A design call of the Antigravity plan of 7 December 2026: skills and the org rules file reach Antigravity through its supported folders, which the terms of Google permit. So a session on a Gemini model lists the skills of Antigravity, and its chips work as for Claude and Codex.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'skill-start', modelChoice: 'gemini' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'tab',
      title: 'Skill tab',
      description:
        'Cal pressed the skill chip plans in the sent message of this session on Gemini 4 Neon High. The skill opens in the temporary tab, as for Claude. Its header shows the name of the skill, then "Antigravity skill", because the chip opens the skill of the agent of its message. Its address is skills/antigravity/plans after the workspace. On a phone, the skill opens as a page of the Files tab.',
      rationale:
        'Skill tab decision 1 B of 24 November 2026: a chip in a sent message opens the skill of the agent of that message. The header names the agent after the name, because two agents can hold skills with one name and different texts. Antigravity decision 3 B of 8 December 2026 names the agent Antigravity, so the label says "Antigravity skill".',
      props: {
        conversation: 'skill-answer',
        focus: 'files',
        tab: 'skill',
        temporary: 'opened',
      },
    },
  ],
})
