import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../../screens/NewWorkspaceScreen'

export const branchTarget = defineScreen({
  title: 'Target choice',
  description:
    'Cal picked calummoore/checkout-autocomplete, the branch of Checkout address autocomplete, whose pull request #482 waits for its merge, and opened the control again. The dropdown has two parts. Start from checks calummoore/checkout-autocomplete. Target, under a hairline, has two rows: calummoore/checkout-autocomplete, which is checked, and main. A member who stacks on a branch, or works on a long-lived branch such as develop, targets the picked branch. A member who branches off a branch can still target main. The picked branch is checked first, so a member who forgets the choice gets a pull request with only the new work. The line under them says that the pull request then holds only the new work. A press on a row of Target closes the dropdown on that target. The words never say fork, because on GitHub a fork is a copy of the repository. When the dropdown runs out of room, as in the frame of the catalogue, the list of branches scrolls, and the Target part stays in view. A phone shows the same two parts in the sheet. The variants show Target main, and the closed control on each target.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, branch: 'picked', branchMenu: 'open' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'default',
      title: 'Target main',
      description:
        'Cal chose main in the Target part, then opened the control again. The check is on main, and the line under the rows says that the pull request also holds the commits of the branch calummoore/checkout-autocomplete. The control above the dropdown names calummoore/checkout-autocomplete → main.',
      props: { target: 'default' },
    },
    {
      slug: 'picked',
      title: 'Picked branch',
      description:
        'Cal picked calummoore/checkout-autocomplete in the list, and the dropdown closed. The control names the branch alone, because the work targets it, which New workspace selects first. Send creates Saved carts, which stacks on that branch. A phone puts the control on a line of its own under the repository picker.',
      props: { branchMenu: 'closed' },
    },
    {
      slug: 'target-main',
      title: 'Target main, closed',
      description:
        'Cal chose main in the Target part, and the dropdown closed. The control names calummoore/checkout-autocomplete → main, with → main in the muted colour of the effort of the model picker, so Cal sees that target before Send. Send creates Saved carts, which starts from that branch and targets main, so Changes and Create PR compare with main. A long name ends in an ellipsis at its end, and → main and the chevron stay in view.',
      props: { branchMenu: 'closed', target: 'default' },
    },
  ],
})
