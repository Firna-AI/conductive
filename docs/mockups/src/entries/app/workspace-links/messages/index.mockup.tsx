import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/link-a-workspace']

export const workspaceLinkMessages = defineScreen({
  title: 'Pasted link',
  description:
    'In Checkout address autocomplete, Cal pasted the link of Saved carts into the message box. The link became a chip in the text at once, between the words before and after it. The box keeps the plain link of each chip, so a draft that comes back shows the same chips. A chip is one unit of the text, so Backspace removes the whole chip. The list shows Saved carts at the top of General, where its agent works on the first message.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'workspace-link' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'sent',
      title: 'Sent',
      description:
        'Cal sent the message. It shows the chip of Saved carts, and the agent looks for the branch of that workspace. The agent gets the plain link, and its list tool gives the link of each workspace, so the agent knows which workspace the link names.',
      props: { conversation: 'link-sent', composer: 'empty' },
      useCasePaths: flow,
    },
    {
      slug: 'other-org',
      title: 'Link of another org',
      description:
        'Cal sent the link of a workspace of Futex, another org of Cal. It is no chip, but a link, and the long link breaks to fit the line. The chat finds a workspace only in the list of the org that it shows, so the link is no chip, also for a member of both orgs. A press opens that workspace of Futex in the app, in the same window, as a chip does. A link to a workspace that was removed, or that the reader cannot see, is such a link too. The mockups draw no workspace of Futex, so here the link opens no screen.',
      props: { conversation: 'other-org-link', composer: 'empty' },
    },
  ],
})
