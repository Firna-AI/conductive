import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../../screens/NewWorkspaceScreen'

export const branchPicker = defineScreen({
  title: 'Branch dropdown',
  description:
    'Cal pressed the branch control. Its dropdown opens below it, in the box of a menu. Its first part, Start from, has a search field at the top. main comes first, with the note default, and its check shows that the form holds it. The other branches of acme/storefront follow, newest commit first, each with the time since its newest commit. The default branch is the usual start, and members pick the branches that they work on now. The Worker reads the list live from GitHub with the token of the member, so each member sees only what GitHub shows to that member. main offers no target choice, so the dropdown has no Target part. A press on calummoore/checkout-autocomplete picks it and closes the dropdown, and a press on main closes it. A phone opens the dropdown as a sheet titled Branch, with rows of touch size. The variants show a search, a search without a match, the list while it loads, and a read of GitHub that failed.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, branchMenu: 'open' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'search',
      title: 'Search',
      description:
        'Cal typed checkout. The list keeps the two branches whose names hold it, newest commit first, and it highlights the first one, which Enter picks. The name main does not hold it, so its row goes too. The search filters the full branch list, so it also finds a branch of a long list that the first rows do not show.',
      props: { branchMenu: 'search' },
    },
    {
      slug: 'no-match',
      title: 'No match',
      description:
        'No branch name holds zipcode, so one line says Nothing matches “zipcode” in place of the rows. The text stays as Cal typed it.',
      props: { branchMenu: 'no-match' },
    },
    {
      slug: 'loading',
      title: 'Loading',
      description:
        'The dropdown just opened, and the Worker reads the branches from GitHub. main shows at once, because the form knows the default branch without a read of GitHub, and one line says Loading branches… in place of the other rows. They show as soon as the read answers.',
      props: { branchMenu: 'loading' },
    },
    {
      slug: 'failed',
      title: 'Read failed',
      description:
        'GitHub did not answer the read of the branches. main still shows, and a notice under it says that the branches did not load, with Try again, which reads them again. A failed read does not stop the form, so Cal can still start from main and send.',
      props: { branchMenu: 'failed' },
    },
  ],
})
