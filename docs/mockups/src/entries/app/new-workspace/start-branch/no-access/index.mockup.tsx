import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../../screens/NewWorkspaceScreen'

export const branchNoAccess = defineScreen({
  title: 'No GitHub access',
  description:
    "Priya, a member of Acme, opens the branch control, and her GitHub account cannot read acme/storefront. Under Start from, main shows, and a notice under it says that her GitHub account can't read acme/storefront, and that its branches show here once she has access on GitHub. Access comes from GitHub, so the notice offers no action in the app. A phone shows the same notice in the sheet.",
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, branchMenu: 'no-access', viewer: 'member' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'refused',
      title: 'Refused for no access',
      description:
        "Priya kept a draft that starts from calummoore/checkout-autocomplete and targets it, so the control names that branch alone. Since then she lost her access to acme/storefront on GitHub. Send gets a refusal: the notice over the composer says that the workspace wasn't created, because her GitHub account can't read acme/storefront, and that her message is kept. Try again sends it again, which works once she has access. A start from the default branch skips the branch check, so only a picked branch gets this refusal.",
      props: { branchMenu: 'closed', branch: 'picked', result: 'no-access' },
    },
  ],
})
