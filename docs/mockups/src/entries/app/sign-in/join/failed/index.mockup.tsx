import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../../screens/WaitlistScreen'

export const signInJoinFailed = defineScreen({
  title: 'Join link that did not work',
  description:
    'Sam opened an invite link whose code is used up, and signed in with GitHub. The account exists without app access, so the waitlist opens. The sign-in creates the account before it uses the code, so Sam still gets an email at an approval. A notice above the empty field says that the link is used up, and asks for another invite. The notice names the reason, so Sam knows whether to ask for another invite or to check the link. A code that an operator disabled, or a code that does not exist, names its own reason.',
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'verified',
    code: 'used-up',
    from: 'link',
    invitations: 'none',
  },
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'paused',
      title: 'Sign-ups paused',
      description:
        'Sam opened the invite link while sign-ups are paused. The code of the link stays unused, and the notice asks Sam to open the link again later. A signed-in person who waits and opens the link again after the pause uses its code at once.',
      props: { code: 'paused' },
    },
  ],
})
