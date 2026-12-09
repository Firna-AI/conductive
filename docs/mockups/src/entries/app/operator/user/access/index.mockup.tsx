import { defineScreen } from '@mokly/mokly'
import {
  OperatorUserScreen,
  operatorUserSchema,
} from '../../../../../screens/OperatorUserScreen'

export const operatorUserAccess = defineScreen({
  title: 'Ways in',
  description:
    'App access gives the way in of each user and its time. Here @rho-9 came in with the invite code Launch week, and the label opens a search for that code. Each way in links to what let the user in, so the operator can trace misuse back to a code, a person, or an org. The canonical user page shows an account from before the waitlist, and the page of a person who waits shows an approval. The child pages show a referral code, an org invitation, an operator, an approval email that never went, and open sign-up.',
  relatedDocs: [],
  propSchema: operatorUserSchema,
  props: { page: 'inviteCode', dialog: 'none' },
  render: (props, context) => (
    <OperatorUserScreen state={props} viewport={context.viewport} />
  ),
})
