import { defineScreen } from '@mokly/mokly'
import {
  appDomain,
  productName,
} from '../../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../../screens/WaitlistScreen'

export const signInWaitlistNoEmail = defineScreen({
  title: 'No verified email',
  description: `Sam's GitHub account has no verified email, so no email can go out at the approval. The line promises no email. It says that ${productName} opens here once Sam is approved, so the words say where the app opens, not what is missing. The code field stays, and no org invitation shows, because an org invitation needs a verified email of the GitHub account.`,
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'none',
    code: 'none',
    from: 'field',
    invitations: 'none',
  },
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
})
