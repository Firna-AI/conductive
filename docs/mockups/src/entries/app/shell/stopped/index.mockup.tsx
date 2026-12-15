import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const sandboxStopped = defineScreen({
  title: 'Sandbox stopped',
  description:
    'The sandbox stopped while the workspace was open, for example in a background tab. The chat history stays, and Resume starts the sandbox again. All files and Changes keep the lists that the workspace saved. An open file tab keeps the file that it shows, and a file or a change that a member opens starts the sandbox again.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'stopped' },

  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'during-turn',
      title: 'Stopped during a turn',
      description:
        'The sandbox stopped while the agent worked, so the turn ended without a Stop from a member. The running tool call shows as stopped, and the chat says "The agent stopped". Resume starts the sandbox again.',
      rationale:
        'The user chose option C of decision 72: the chat names the member who pressed Stop. Here no member pressed Stop, so the line names no member, as the chat protocol says.',
      props: { conversation: 'sandbox-stopped', banner: 'none' },
    },
    {
      slug: 'memory',
      title: 'Stopped with its programs',
      description:
        'The idle stop kept the running programs of the cloud computer in memory, such as its services, the commands in its terminals, and its dev servers. The bar says "Your files, chat, and running programs are saved." with Resume, and so do the panels of the files and the tools. Resume brings the programs back, as app/shell/starting/memory shows.',
      rationale:
        'Cal chose instabox decision 3 C on 4 December 2026, a stop that keeps memory on each cloud computer that can keep it, and instabox decision 6 A on 7 December 2026: only the idle stop and the backstop of the provider keep memory. The bar says what this stop kept, not what each stop keeps. So a stop that ended every program keeps the words of app/shell/stopped, and no words name a provider.',
      props: { lastStop: 'memory' },
      useCasePaths: ['user-flows/resume-with-programs'],
    },
  ],
})
