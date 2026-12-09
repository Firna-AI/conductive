import { defineScreen } from '@mokly/mokly'
import {
  OperatorOrgsScreen,
  operatorOrgsSchema,
} from '../../../../screens/OperatorOrgsScreen'

export const operatorOrgs = defineScreen({
  title: 'Orgs',
  description:
    'The Orgs tab lists every org, newest first, 20 at a time with Show more. Each row gives the creation day, the provider account of the org by its ID, the members, the workspaces, the running cloud computers, and the state of a suspended or deleted org. A phone has no Account column, so a second line under the name says which account the org runs on. The newest org, Acme Labs, is the test org that the operator created on e2b. Each name opens the page of the org. The search finds an org by name, by org ID, by the ID of a cloud computer, or by a preview address. An abuse report names a cloud computer or a preview address, not an org.',
  relatedDocs: [],
  propSchema: operatorOrgsSchema,
  props: { search: 'newest' },
  render: (props, context) => (
    <OperatorOrgsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'search',
      title: 'Search by name',
      description:
        'A search for “north” finds the two orgs whose names hold it.',
      props: { search: 'name' },
    },
    {
      slug: 'lookup',
      title: 'Search by preview address',
      description:
        'A preview address from an abuse report finds the org of its workspace. The line under the name says what matched.',
      props: { search: 'preview' },
    },
    {
      slug: 'none',
      title: 'No match',
      description:
        'A search that finds no org says so, and the line above says what the search takes.',
      props: { search: 'none' },
    },
  ],
})
