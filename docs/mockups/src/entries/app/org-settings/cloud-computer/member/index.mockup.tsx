import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const computerMember = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya, a member who is not an admin, sees the last build and its history, both scripts as text, the names of the environment variables with the Secret mark of each secret one, and the skills repository, acme/agent-skills, as text, with the rows "Rules file: global/AGENTS.md" and "Trust: Not trusted", the hint of that choice, and the 12 skills that the lookup found under it. The tab has no Build computer, no Save script, no Add variable, and no Save repository. No variable can be changed or deleted, and no mark has a switch. The intro says that only an admin can change the computer, because a changed script reaches every new cloud computer of the org and runs during the turns of other members. Priya sees the Secret marks, because the app hides only those values in agent output and start logs.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', viewer: 'member' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'repositories-changed',
      title: 'Repositories changed, seen by a member',
      description:
        'Priya opens the tab after the build of acme/admin-dashboard failed. The title of the notice under the intro says that the last build failed. Its body says that acme/admin-dashboard is ready after a build succeeds, and that an admin can try the build again. The notice and the card have no Try again.',
      props: { repositoryChange: 'added', build: 'failed' },
    },
    {
      slug: 'no-skills',
      title: 'No skills repository, seen by a member',
      description:
        'Acme has no skills repository yet. Priya sees the Skills section with its description, and the text "An admin can choose one." in place of the repository.',
      props: { skills: 'none' },
    },
    {
      slug: 'private-skills',
      title: 'Private skills repository, seen by a member',
      description:
        'Acme saved acme/agent-skills while it is private on GitHub. In place of the list, Priya sees the notice that acme/agent-skills is private, that agents get no skills from it, and that an admin can choose a public repository. A member whose GitHub sign-in cannot see the private repository gets the notice of a repository that is not found instead.',
      props: { skills: 'private' },
    },
    {
      slug: 'skills-not-found',
      title: 'Skills repository not found, seen by a member',
      description:
        'Acme saved acme/agent-skils, with a typo. In place of the list, Priya sees the notice that acme/agent-skils was not found, that GitHub has no public repository with this name, and that an admin can check the name.',
      props: { skills: 'not-found' },
    },
  ],
})
