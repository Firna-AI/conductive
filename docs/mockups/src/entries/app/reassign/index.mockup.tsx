import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const reassign = defineScreen({
  title: 'Reassign a workspace',
  description:
    'The header names the owner of the workspace, Cal. An admin of the org opens the menu and picks another member to own it. The menu says that each session keeps its agent login. A new owner changes no login, and the cloud computer keeps running. On a phone the owner is an avatar in the header, and the menu is a sheet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'reassign' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'member',
      title: 'Seen by a member',
      description:
        'Priya, a member who is not an admin, opens the workspace of Cal. The header names Cal as the owner, without the menu that reassigns it, and without Archive, because only the owner of the workspace and the admins of the org archive it. The rail shows the avatar of Priya. Cal started the session and lets other members use the Claude login, so the composer says "Cal\'s login" after the model picker.',
      props: { overlay: 'none', viewer: 'member' },
    },
    {
      slug: 'member-stop',
      title: 'Stop seen by a member',
      description:
        'Priya, a member who is not an admin, opens the workspace of Cal after Cal stopped the agent. The chat names the member who pressed Stop, so Priya sees "Cal stopped the agent". Cal sees "You stopped the agent", as the Interrupted state of the chat shows.',
      props: {
        overlay: 'none',
        viewer: 'member',
        conversation: 'interrupted',
        banner: 'none',
      },
    },
  ],
})
