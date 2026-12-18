import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsTrust = defineScreen({
  title: 'Trusted repository',
  description:
    'Cal trusted acme/agent-skills and saved. The switch "Trust this skills repository" under the Repository and Rules file fields is on. Its hint says that Claude can run automatic commands from the skills of this repository, including future updates, with the access of the workspace, and that running cloud computers keep their current trust until their next start or resume. "How trust works" opens the guide in a new tab. Save repository is off. Save repository keeps its name, because the trust choice is part of the repository.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/trust',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skillsTrust: 'trusted' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'unsaved',
      title: 'Trust turned on, not saved',
      description:
        'acme/agent-skills is untrusted, and Cal turned the switch on without saving. The hint now says what trust does, and Save repository is on. Nothing changes until Save. Save repository saves the field and the switch together, so an admin can trust a new repository before its first Save.',
      props: { skillsTrust: 'unsaved' },
    },
    {
      slug: 'replaced',
      title: 'Another repository in the field',
      description:
        'acme/agent-skills is trusted, and Cal typed acme/team-skills in its place without saving. The Rules file field is empty, and its hint starts with "A new repository starts without a rules file." The switch is off, and its hint starts with "A new repository starts untrusted." The list still shows the 12 skills of the saved acme/agent-skills. Save repository is on. A change of the field clears the trust, so the trust of acme/agent-skills never passes to acme/team-skills. It also clears the rules file, because its path names a file of the saved repository.',
      props: { skillsTrust: 'replaced' },
    },
    {
      slug: 'member',
      title: 'Trusted, seen by a member',
      description:
        'Priya, a member who is not an admin, sees acme/agent-skills, "Rules file: global/AGENTS.md", and "Trust: Trusted" as read-only rows. Under them come the hint of trust, the note, and "How trust works". The section has no switch and no Save, because the choice changes what Claude does in every workspace of the org. Priya still sees it, because it also covers the skills and custom slash commands of her own workspaces.',
      props: { skillsTrust: 'trusted', viewer: 'member' },
    },
  ],
})
