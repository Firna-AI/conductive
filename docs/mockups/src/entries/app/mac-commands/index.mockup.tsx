import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

const flow = ['user-flows/mac-command']

export const macCommandsInChat = defineScreen({
  title: 'Commands on a Mac',
  description:
    'In the chat of the web app, the agent asked to run a command on the Mac of Cal, who sent the message. The request waits as a compact message just above the composer: the command, the Mac, the time limit, and Details. It shows the state only, because Cal answers in the Mac app. Every member who opens the workspace sees the state of the command. The header and the workspace list show Needs input.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'mac-waiting' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'denied',
      title: 'Denied',
      description:
        'Cal denied the command in the Mac app. The agent goes on without it.',
      props: { conversation: 'mac-denied' },
    },
    {
      slug: 'done',
      title: 'Done',
      description:
        'The command ran on the Mac. Its card at its place in the chat shows the time that it took and its output, which went back to the agent. Long output shows its first ten lines, and its last lines fade out, with Show all under it. Show all shows the whole output, and then Show less makes it short again. The whole output stays in the page, so a search of the page and a copy get all of it. When the turn ends, the card folds with the work of the turn at its place, as `app/chat/work/mac-command` shows.',
      props: { conversation: 'mac-done' },
      useCasePaths: flow,
    },
    {
      slug: 'unavailable',
      title: 'Mac not available',
      description:
        'The Mac of Cal is asleep, or the Mac app is closed. The tool tells the agent that the Mac is not available, and the agent goes on without it.',
      props: { conversation: 'mac-unavailable' },
    },
    {
      slug: 'mac-access-off',
      title: 'Mac access off',
      description:
        'An older request in the chat. Before agents could always ask, a workspace with Mac access off refused each request at once, with no question on the Mac. The card at its place says Mac access off, and its line says that Mac access is off in the Capabilities of this workspace. The tool gave the agent the same reason, and the agent went on without the Mac. No new request ends this way.',
      props: { conversation: 'mac-access-off' },
    },
  ],
})
