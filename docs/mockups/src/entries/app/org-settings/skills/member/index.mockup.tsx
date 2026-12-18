import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsMember = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya, a member who is not an admin, sees the skills repository, acme/agent-skills, as text, with the rows "Rules file: global/AGENTS.md" and "Trust: Not trusted", the hint of that choice, and the 12 skills that the lookup found under it. The tab has no field, no switch, and no Save repository, because only an admin changes the skills repository.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', viewer: 'member' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-skills',
      title: 'No skills repository, seen by a member',
      description:
        'Acme has no skills repository yet. Priya sees the Skills section with its description, and the text "An admin can choose one." in place of the repository.',
      movedFrom: 'app/org-settings/cloud-computer/member/no-skills',
      props: { skills: 'none' },
    },
    {
      slug: 'private-skills',
      title: 'Private skills repository, seen by a member',
      description:
        'Acme saved acme/agent-skills while it is private on GitHub. In place of the list, Priya sees the notice that acme/agent-skills is private, that agents get no skills from it, and that an admin can choose a public repository. A member whose GitHub sign-in cannot see the private repository gets the notice of a repository that is not found instead.',
      movedFrom: 'app/org-settings/cloud-computer/member/private-skills',
      props: { skills: 'private' },
    },
    {
      slug: 'skills-not-found',
      title: 'Skills repository not found, seen by a member',
      description:
        'Acme saved acme/agent-skils, with a typo. In place of the list, Priya sees the notice that acme/agent-skils was not found, that GitHub has no public repository with this name, and that an admin can check the name.',
      movedFrom: 'app/org-settings/cloud-computer/member/skills-not-found',
      props: { skills: 'not-found' },
    },
  ],
})
