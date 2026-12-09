import { defineScreen } from '@mokly/mokly'
import {
  OperatorUsersScreen,
  operatorUsersSchema,
} from '../../../../screens/OperatorUsersScreen'

export const operatorUsers = defineScreen({
  title: 'Users',
  description:
    'The Users tab lists every user, newest first, 20 at a time with Show more. Each row gives the join day, the orgs, the workspaces that the user owns, and the state of a suspended user or of a person who waits: Suspended or Waiting, under the login. A person who waits has an account, so the list counts them as a user, as the Overview does. The list shows no email address, so the section holds the least personal data. Each login opens the page of the user. The search finds a user by GitHub login, name, or numeric GitHub ID.',
  relatedDocs: [],
  propSchema: operatorUsersSchema,
  props: { search: 'newest' },
  render: (props, context) => (
    <OperatorUsersScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'search',
      title: 'Search',
      description: 'A search for “dan” finds two users by login and name.',
      props: { search: 'name' },
    },
    {
      slug: 'none',
      title: 'No match',
      description:
        'A search that finds no user says so, and the line above says what the search takes.',
      props: { search: 'none' },
    },
  ],
})
