import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const restart = defineScreen({
  title: 'Restart the software of a workspace',
  description:
    'The header state of a ready workspace is a button. It opens a menu with Restart, and a note says that Restart restarts the agents and the port previews and installs updates, and that services keep running. On a phone the menu is a sheet. Every member of an org that is not suspended can restart a workspace whose owner is not suspended. Restart keeps the shells of the terminals. An open terminal tab disconnects and offers Reconnect, which works again when the agents are back.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'confirm',
      title: 'Restart while an agent works',
      description:
        'An agent works when the member presses Restart. A question says that Restart stops its turn and the commands that agents started, and that services and the commands in the terminals keep running. Cancel keeps the agent working. A restart is a main way out of a stuck turn, so the question asks and does not refuse.',
      props: { overlay: 'restart-confirm', conversation: 'running' },
    },
    {
      slug: 'restarting',
      title: 'After Restart',
      description:
        'The header and the row show Starting until the agents are back. The chat stays, and the composer takes a message for later.',
      props: { overlay: 'restarting' },
    },
    {
      slug: 'update-check-failed',
      title: 'The update check failed',
      description:
        'The cloud computer could not check for updates in time. A toast says so, and the restart goes on with the installed software.',
      props: { overlay: 'restart-update-failed' },
    },
    {
      slug: 'failed',
      title: 'The restart failed',
      description:
        "The agents did not come back within 3 minutes, or the restart command failed. The workspace shows Couldn't start, with its message and Try again.",
      props: { overlay: 'none', sandbox: 'error', startError: 'restart' },
    },
  ],
})
