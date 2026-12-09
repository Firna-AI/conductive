import { defineScreen } from '@mokly/mokly'
import {
  OperatorUserScreen,
  operatorUserSchema,
} from '../../../../../screens/OperatorUserScreen'

export const operatorUserWaiting = defineScreen({
  title: 'Person who waits',
  description:
    'The page of a person on the waitlist. The notice says since when they wait, and that they see only the waitlist screen. The page has no app access, no referral code, and no orgs yet. Approve sits in the header beside Suspend user.',
  relatedDocs: [],
  propSchema: operatorUserSchema,
  props: { page: 'waiting', dialog: 'none' },
  render: (props, context) => (
    <OperatorUserScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'approve',
      title: 'Approve',
      description:
        'Approve asks the same question as on the Waitlist tab: it names the person, says that an email tells them, because their GitHub account has a verified email, and says that an approval is final.',
      props: { dialog: 'approve' },
    },
    {
      slug: 'approved',
      title: 'Approved, email not sent yet',
      description:
        'After the approval, App access names the operator who approved and the time. The approval email did not go yet, and the app tries again on its own, so the page offers no action. The new referral code has no uses yet.',
      props: { page: 'approved' },
    },
    {
      slug: 'emailed',
      title: 'Approved, email sent',
      description: 'Once the email goes, App access gives the time it went.',
      props: { page: 'emailed' },
    },
    {
      slug: 'approve-no-email',
      title: 'Approve, no verified email',
      description:
        'The question before Approve on the page of @kenji-w, whose GitHub account has no verified email. It says that Kenji gets app access now and sees it at their next visit, and that no email goes out, because the account has no verified email. Approve leads to the page after the approval, whose Approval email row says “Not sent”.',
      props: { page: 'waitingNoEmail', dialog: 'approve' },
    },
  ],
})
