import { defineScreen } from '@mokly/mokly'
import { productDomain } from '../../../../../../src/shared/brand'
import { LegalScreen } from '../../../screens/LegalScreen'

export const terms = defineScreen({
  title: 'Terms of use',
  description:
    'The terms of use of the site, with the operator details and service rules. The footer, the sign-in screen, and the page before GitHub link here. The text comes from the document that the site serves, so the mockup and the site show the same words.',
  relatedDocs: [],
  address: `${productDomain}/terms`,
  props: {},
  render: (_props, context) => (
    <LegalScreen page="terms" viewport={context.viewport} />
  ),
})
