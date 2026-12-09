import { defineScreen } from '@mokly/mokly'
import {
  OperatorUserScreen,
  operatorUserSchema,
} from '../../../../../../screens/OperatorUserScreen'

export const operatorUserAccessOpenSignUp = defineScreen({
  title: 'Open sign-up',
  description:
    '@mira-l signed in for the first time while the waitlist was off, and got app access at once. App access says “Open sign-up by @calummoore”, the operator who turned off the waitlist, with the time of the grant. The record names that operator, so each grant traces back to a person, as an approval does. Open sign-up sends no email, so the page has no Approval email row.',
  relatedDocs: [],
  propSchema: operatorUserSchema,
  props: { page: 'openSignUp', dialog: 'none' },
  render: (props, context) => (
    <OperatorUserScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'waited',
      title: 'Open sign-up after a wait',
      description:
        '@noor-a joined the waitlist on 5 Nov, and came back after the operator turned off the waitlist. The first request of that visit gave app access, so Joined and Since show different days. Access comes at the next visit, not to everyone at once, so the app counts no person who never comes back. The source is open sign-up.',
      props: { page: 'openSignUpWaited' },
    },
  ],
})
