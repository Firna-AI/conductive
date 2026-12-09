import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const accountInvites = defineScreen({
  title: 'Invite code, sign-ups paused',
  description:
    'The operator has paused sign-ups. The invite link and Copy stay, because the user can still share the link, and 3 of 5 invites are still left. A code that the pause stopped stays unused, so the count does not drop. A notice in place of the description says that the link works again when sign-ups resume. The section is at the end of the General tab, on this page and on its variants.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, invites: 'paused' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'used-up',
      title: 'Every invite used',
      description:
        'All 5 invites are used, so 0 of 5 are left. The section says that the invites let 5 people skip the waitlist, and shows no link and no Copy, because a used-up link lets nobody in. Used invites do not come back, and the page names nobody who used one.',
      props: { invites: 'used-up' },
    },
    {
      slug: 'disabled',
      title: 'Turned off',
      description:
        'An operator disabled the invite code. The section says Off, and that the product turned off the code. It shows no link, no Copy, and no count. A disable is final, so the page offers nothing to turn the code on again.',
      props: { invites: 'disabled' },
    },
    {
      slug: 'open-sign-up',
      title: 'Open sign-up',
      description:
        'An operator turned off the waitlist, and sign-ups are not paused, so anyone can sign up. A notice in place of the description says that anyone can sign up now and that the invites stay for later. The invite link, Copy, and 3 of 5 invites left stay. The link signs a person in without a use of its code, so the count does not drop. The words never name the waitlist switch, because the user sees only its result.',
      props: { invites: 'left', openSignUp: 'on' },
    },
  ],
})
