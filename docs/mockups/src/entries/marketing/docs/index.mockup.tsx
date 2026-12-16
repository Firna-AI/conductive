import { defineScreen } from '@mokly/mokly'
import { productDomain } from '../../../../../../src/shared/brand'
import {
  DocsScreen,
  docsOverview,
  docsSchema,
} from '../../../screens/DocsScreen'

export const docs = defineScreen({
  title: 'Docs',
  description:
    'The overview of the public docs, at /docs, with the header and the footer of the site. A desktop shows the guides in three groups in a sidebar, with Overview marked, the page with its contents beside it, and a link on to Get started. A phone shows the Docs menu bar under the header, and the contents as On this page under the lead. The Docs links of the header and the footer lead here. The docs are pages of the site, so they run no script and set no cookie. The phone menu and On this page are native disclosures, which open and close without a script.',
  relatedDocs: [],
  address: `${productDomain}/docs`,
  propSchema: docsSchema,
  props: docsOverview,
  render: (props, context) => (
    <DocsScreen state={props} viewport={context.viewport} />
  ),
})
