import { defineScreen } from '@mokly/mokly'
import { productDomain } from '../../../../../../src/shared/brand'
import { MarketingScreen } from '../../../screens/MarketingScreen'

export const marketingOpenSignUp = defineScreen({
  title: 'Open sign-up',
  description:
    'The home page while an operator has turned off the waitlist and sign-ups are not paused. The page stays the same as at all other times, with Sign up as its main action. Sign up leads to the GitHub sign-in, which gives app access at once in this state. The sentence under the last call to action says that the app opens when the account gets access. That is true in both states, so the site reads no state of sign-up.',
  relatedDocs: [],
  address: productDomain,
  props: {},
  useCasePaths: ['user-flows/open-sign-up'],
  render: (_props, context) => <MarketingScreen viewport={context.viewport} />,
})
