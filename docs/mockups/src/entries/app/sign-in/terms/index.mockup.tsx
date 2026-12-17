import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../src/shared/brand'
import { TermsConsentScreen } from '../../../../screens/TermsConsentScreen'

export const signInTerms = defineScreen({
  title: 'Terms before GitHub',
  description:
    'The page that the app shows before GitHub when a sign-in starts without the agreement to the current terms, such as from the menu of the Mac app. Continue with GitHub agrees and goes on to GitHub. The sign-in screen of the app shows the same agreement beside Continue with GitHub, so this page shows only when a sign-in starts elsewhere.',
  relatedDocs: [],
  address: `${appDomain}/api/auth/github`,
  props: {},
  render: (_props, context) => (
    <TermsConsentScreen viewport={context.viewport} />
  ),
})
