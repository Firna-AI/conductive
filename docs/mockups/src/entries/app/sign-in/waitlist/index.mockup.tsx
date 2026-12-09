import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../screens/WaitlistScreen'

export const signInWaitlist = defineScreen({
  title: 'Waitlist',
  description:
    'The only screen of a person who signed in with GitHub but has no app access yet, here Sam Okafor. It says that Sam is on the waitlist, and it names the address that gets an email when an operator approves Sam: sam@example.com, the primary verified email of the GitHub account. So Sam knows which inbox to watch. Operators approve people in any order, so the screen names no place in line. The field takes an invite code: one that an operator made, or the invite code of a user. The words say "invite code" for both kinds, and never "referral". Use code lets Sam in at once, and Get started opens. The foot of the card names the GitHub account, with Sign out, which returns to the sign-in. The child pages show a code that was not found, a code that the pause of sign-ups stopped, an org invitation, also when the pause stops its Accept, and an account with no verified email.',
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'verified',
    code: 'none',
    from: 'field',
    invitations: 'none',
  },
  useCasePaths: ['user-flows/sign-up'],
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
})
