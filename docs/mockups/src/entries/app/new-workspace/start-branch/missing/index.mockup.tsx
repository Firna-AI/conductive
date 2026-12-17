import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../../screens/NewWorkspaceScreen'

export const branchMissing = defineScreen({
  title: 'Missing branch',
  description:
    "Cal sent the message from calummoore/checkout-autocomplete, and GitHub no longer has that branch: pull request #482 merged while Cal wrote, and GitHub deleted its branch. The create is refused, because a start that fails later would fail again at each Try again, and a quiet start from main would ignore the pick of Cal. The control still names the branch alone, because the work targets it. The notice over the composer says that the workspace wasn't created, that the branch calummoore/checkout-autocomplete is no longer on GitHub, and that the message is kept. Start from main puts the control back on main, without the Target part in its dropdown, and keeps the message, so Send then creates the workspace from main. The child page shows the same refusal in the dialog.",
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, branch: 'picked', result: 'missing-branch' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
