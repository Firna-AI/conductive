import { defineScreen } from '@mokly/mokly'
import {
  InvitationsScreen,
  invitationsSchema,
} from '../../../../screens/InvitationsScreen'

export const signInInvitations = defineScreen({
  title: 'Invitations',
  description:
    'The page after the GitHub sign-in when orgs invited a verified email of the GitHub account. It shows before the app opens an org or Get started. Each invitation names its org and the invited email. Accept invitation joins that org and opens it. The app joins nobody on its own, so the page has no Decline. Continue to workspaces accepts nothing, and the app opens as usual: here Get started, because Cal has no org yet. With no invitation, the app opens as usual, so the page has no empty state.',
  relatedDocs: [],
  propSchema: invitationsSchema,
  props: { result: 'list' },
  render: (props, context) => (
    <InvitationsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Not accepted',
      description:
        'The accept of the Acme invitation failed. The notice names the org and gives the message of the server. Try again accepts it again. The list stays, and Continue to workspaces still accepts nothing.',
      props: { result: 'accept-failed' },
    },
    {
      slug: 'not-loaded',
      title: 'Not loaded',
      description:
        'The list of invitations did not load, so the app cannot tell whether invitations wait. The notice names what failed and gives the message of the server. Try again loads the list again. Continue to workspaces opens the app without it.',
      props: { result: 'load-failed' },
    },
  ],
})
