import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

const flow = ['user-flows/mac-command']

export const macCommands = defineScreen({
  title: 'Device commands',
  description:
    'An agent in the cloud asks to run a command on this Mac. The request waits in the chat as a compact message, just above the composer: the exact command, the time limit, Deny, and Allow. Details opens the folder, the reason, the workspace, and the sender. The arrow beside Allow opens Always allow, Allow all commands for 15 minutes, and Allow all commands until I stop. The header and the workspace list show Needs input. The request goes to the Mac of the person who sent the turn, also when another member started the session. The command runs with the permissions of that person, with an output limit.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'prompt',
    change: 'none',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  useCasePaths: flow,
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'more-choices',
      title: 'More ways to allow',
      description:
        'The arrow beside Allow opens the other three choices, each with what it covers. Always allow covers this exact command on this Mac. Allow all commands for 15 minutes covers every command from this workspace on this Mac. Allow all commands until I stop covers the same, until the user stops it, for work that needs more than 15 minutes.',
      props: { command: 'choices' },
    },
    {
      slug: 'long-limit',
      title: 'Longer time limit',
      description:
        'The agent asks for 10 minutes for the whole Safari suite. The request shows why the agent asks for more than the usual limit, under the time limit. A command gets 60 seconds by default and up to 120 seconds without a reason. A longer limit, up to 30 minutes, needs a reason.',
      props: { command: 'prompt-long' },
    },
    {
      slug: 'notification',
      title: 'Notification',
      description:
        'The Mac app is in the background, so its window buttons are grey, and macOS shows a notification at the top right. The notification opens the workspace, where the request waits above the composer.',
      props: { command: 'notification' },
      useCasePaths: flow,
    },
    {
      slug: 'allow-all',
      title: 'All commands for 15 minutes',
      description:
        'After Allow all commands for 15 minutes, a bar at the top of the workspace says that every command from it runs on this Mac without asking. It counts down the time left, and offers Extend, Keep until I stop, and Stop. No request asks while the 15 minutes run, so the bar offers Keep until I stop where the user looks when the time runs out. The command ran, and the chat shows its output.',
      props: { command: 'allow-all' },
    },
    {
      slug: 'allow-until-stop',
      title: 'All commands until Stop',
      description:
        'After Allow all commands until I stop, or Keep until I stop in the bar of the 15 minutes, the bar says Until you stop in place of the time left, and offers Stop. The Mac app keeps the grant only in memory, so Stop, a quit of the Mac app, or a sign-out ends it. The command ran, and the chat shows its output.',
      props: { command: 'allow-until-stop' },
    },
    {
      slug: 'keep-failed',
      title: 'Not kept',
      description:
        'The Mac could not turn the 15 minutes into a grant until Stop. The bar names the cause, and keeps the time left, Keep until I stop, and Stop, so the user can act again. The cause stays until the next change of the grant, and the app does not try again by itself.',
      props: { command: 'allow-all', change: 'keep-failed' },
    },
  ],
})
