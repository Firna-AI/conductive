import { defineScreen } from '@mokly/mokly'
import { productDomain } from '../../../../../../src/shared/brand'
import { pricingPlans } from '../../../../../../src/marketing/pricing'
import { PricingScreen } from '../../../screens/PricingScreen'

export const pricing = defineScreen({
  title: 'Pricing',
  description: `The pricing page, at /pricing, with the header and the footer of the site. The header marks Pricing as the current page. The top has the label, the title, and one sentence. Then come the ${pricingPlans.length} plans as quiet boxes, each with its price, what the price covers, and what it includes, and one line under them: the prices are monthly, in US dollars, and exclude VAT and sales tax. How cloud hours count follows: the size of each cloud computer, one pool for the org, every minute of every cloud computer, the stop after a set time without activity, and the extra hours. The last call to action has Sign up and Download for Mac, with the sentence that a new account waits for access. A desktop shows the plans side by side, and in two columns below 1000 px. A phone stacks them. The desktop header and the Product column of the footer link here. The plans, the numbers, and the words come from the module of the site, so the page and this mockup show the same content. The page sells nothing yet, so no plan has a button.`,
  relatedDocs: [],
  address: `${productDomain}/pricing`,
  props: {},
  render: (_props, context) => <PricingScreen viewport={context.viewport} />,
})
