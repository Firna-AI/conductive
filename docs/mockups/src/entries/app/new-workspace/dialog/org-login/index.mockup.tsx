import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogOrgLogin = defineScreen({
  title: 'Org login',
  description:
    'Priya, a member of Acme, has no Claude login of her own. An admin of Acme connected an org login for Claude. By default, the own login of a member comes first, and the org login serves otherwise. Priya writes the task of a new workspace for Opus 5.5. The dialog shows no notice that asks to connect Claude, and Create is on. After the model picker, the footer says "Acme\'s login", so Priya sees that the first message runs on the org login. A phone shows the New workspace page in the same state, with the same label in the bar of its composer.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: {
    ...emptyDialog,
    draft: 'message',
    login: 'org',
    viewer: 'member',
  },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'every-member',
      title: 'Org login for every member',
      description:
        'Cal has a Claude login of his own. An admin of Acme turned on "Use for every member" under the Claude login of Acme. Cal writes the task of a new workspace, and the footer says "Acme\'s login" after the model picker, as for Priya. The first message of the new workspace runs on the org login, not on the own login of Cal. While the org login cannot be used, his own login serves, and the label goes away.',
      props: { viewer: 'admin' },
    },
  ],
})
