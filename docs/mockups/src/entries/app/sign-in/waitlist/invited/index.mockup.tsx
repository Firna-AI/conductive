import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../../screens/WaitlistScreen'

export const signInWaitlistInvited = defineScreen({
  title: 'Org invitation',
  description:
    "Acme invited the verified email of Sam's GitHub account. The invitation shows above the code field, and Accept invitation is the main action: it joins Acme, gives Sam app access in the same step, and opens the org. App access comes with the membership, so nobody joins an org that they cannot use. Org invitations have no count, so the screen names no limit. The code field stays.",
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'verified',
    code: 'none',
    from: 'field',
    invitations: 'pending',
  },
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'paused',
      title: 'Accept during the pause',
      description:
        'Sam pressed Accept invitation while the operator has paused sign-ups. Sam does not join Acme and gets no app access. A notice above the invitation says that it stays, and asks Sam to accept it again when sign-ups resume, because no email goes out when the pause ends. The invitation and Accept invitation stay, and nothing is used up.',
      props: { invitations: 'paused' },
    },
  ],
})
