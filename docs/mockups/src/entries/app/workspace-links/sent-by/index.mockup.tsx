import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/open-a-session-link']

export const sentBy = defineScreen({
  title: 'Sent by an agent',
  description:
    'In Checkout address autocomplete, the agent of the second session, Debounce the address lookups to 250 ms, sent a message to the first session, Address autocomplete. The message shows as a message of Cal, whose message started the turn of that agent, so the agent login and the GitHub token of Cal serve the turn. Its text ends with a blank line, a line of three dashes, and a line that starts with "Sent by:". The app adds these lines. They come at the end, so the first line of a first message still gives the title of its session. The link of the sending session in the last line shows as a session chip: the list mark and the label of the workspace, the icon of a session tab, and the title of the session. The message starts a turn, and the agent of Address autocomplete works on it. A press on the chip shows the second session. The variant shows a message from a session of another workspace.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'sent-by',
    banner: 'checks-running',
  },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'other-workspace',
      title: 'From another workspace',
      description:
        'In Saved carts, the agent works on the first message. The same agent of Checkout address autocomplete sent it a message, which joined the running turn as a new part. Its chip shows W-395, the label of the other workspace, with the list mark of that workspace. The message also names a closed session of W-395, whose long title the chip cuts short. A press on that chip opens Checkout address autocomplete on its workspace page, because the session is closed. It reopens no tab, because the tabs of a workspace are the same for every member. A press on the chip of the last line shows the sending session.',
      props: {
        workspace: 'saved-carts',
        conversation: 'sent-by-other',
        banner: 'no-commits',
      },
      useCasePaths: flow,
    },
  ],
})
