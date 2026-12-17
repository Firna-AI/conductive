import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const cloudComputer = defineScreen({
  title: 'Cloud computer',
  description:
    'The shared cloud computer of the org, which every workspace starts from: the last build with its history, the install script, the startup script, the environment variables, and the skills repository. The startup script says that it runs in the cloud computer of each workspace when it starts or resumes, unless its programs still run, because a stop of some cloud computers keeps the running programs in memory. Each variable has a Secret switch, and a note under the list says what the mark does, that changes reach programs that start after the next start or resume, and that programs that kept running keep their old values. Values are write-only, so a secret never reaches the browser. The Skills section at the end says that the repository must be public. It holds acme/agent-skills in its Repository field, with a hint that changes apply at the next start or resume of each cloud computer. Under it, the Rules file field holds global/AGENTS.md, with a hint that agents in every workspace follow this file, and that changes apply at the next start or resume of each cloud computer. Then the switch "Trust this skills repository" is off. Its hint says that Claude runs no automatic commands from any skill or custom slash command, including the workspace\'s own, and that agents can still choose to run commands that a skill suggests. It ends with the note that running cloud computers keep their current trust until their next start or resume, and with "How trust works", which opens the guide. Then "12 skills" heads the names of the skill folders that the lookup found in acme/agent-skills, in name order. The list shows no descriptions, because each description needs one more request to GitHub. Save repository is off until a field or the switch changes.',
  relatedDocs: [],
  movedFrom: 'app/repository-settings',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
