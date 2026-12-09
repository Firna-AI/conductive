import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../../screens/WaitlistScreen'

export const signInWaitlistPaused = defineScreen({
  title: 'Sign-ups paused',
  description:
    'Sam used a code while the operator has paused sign-ups. The notice says to try the code again later, and that it stays unused. No email goes out when the pause ends, so the notice asks Sam to come back. The field keeps the code. The screen shows the pause only after a stopped code or Accept, because an approval still works during the pause. The pause also stops the Accept of an org invitation, as app/sign-in/waitlist/invited/paused shows.',
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'verified',
    code: 'paused',
    from: 'field',
    invitations: 'none',
  },
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
})
