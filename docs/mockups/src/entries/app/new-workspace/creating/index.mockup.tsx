import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/create-workspace']

export const creating = defineScreen({
  title: 'Creating',
  description:
    'The first message created the workspace. It opened at once as Untitled, on the placeholder branch calummoore/lisbon-7k2q, and joined General. About a second later it took the title Saved carts from that message, and its session tab took the same title. A small model of the operator writes the title, so the request uses no agent login of the member. An automatic name fills only an empty name, so a name that a member set never changes. Its branch took the title too, as calummoore/saved-carts-7k2q, because the sandbox had not created the branch yet. The branch keeps the four random characters, so two equal titles get two branches. Its sandbox starts from the newest good build of the cloud computer of the org, the chat shows each step of the start, and the message waits until the sandbox is ready.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    sandbox: 'starting',
    conversation: 'queued',
    banner: 'no-commits',
  },
  useCasePaths: [...flow, 'user-flows/create-workspace-dialog'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'first-second',
      title: 'First second',
      description:
        'The user just sent the first message. The workspace opens at once and joins General. It has no name yet, so the list, the header, and its session tab show Untitled. Its placeholder branch has a city name, calummoore/lisbon-7k2q. The start shows its first step. About a second later, the title from the first message takes the place of Untitled. When the request for the title fails, the workspace stays Untitled, and the next message with text asks again. A title that comes after the sandbox created the branch leaves the city name on the branch.',
      props: { name: 'untitled' },
      useCasePaths: flow,
    },
  ],
})
