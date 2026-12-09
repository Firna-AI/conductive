import { defineScreen } from '@mokly/mokly'
import { productDomain } from '../../../../../src/shared/brand'
import { MarketingScreen } from '../../screens/MarketingScreen'

export const marketing = defineScreen({
  title: 'Marketing site',
  description:
    'The marketing home page, public at the root of the product domain: a header with Download, Sign in, and Sign up, a hero with the app and the actions Sign up and Download for Mac, six features with real screens, the Mac app with a download for Apple silicon and one for Intel, the smaller features, a last call to action with the same actions, and a footer with a link to the Mac app. The child page open-sign-up shows the same page while the waitlist is off. Each picture is a real screen of this catalogue, with its links and controls turned off, so a visitor stays on the page. Download for Mac leads to the Mac app section, not to one DMG, because the site runs no script to pick the chip of the visitor.',
  relatedDocs: [],
  address: productDomain,
  props: {},
  useCasePaths: ['user-flows/sign-up'],
  render: (_props, context) => <MarketingScreen viewport={context.viewport} />,
})
