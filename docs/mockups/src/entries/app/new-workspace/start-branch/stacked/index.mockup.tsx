import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const stackedStart = defineScreen({
  title: 'Stacked workspace',
  description:
    'Saved carts after a start from calummoore/checkout-autocomplete that targets it. The workspace has its own branch, calummoore/lisbon-7k2q, and the agent works on the first message. The pull request bar names the branch and its base, calummoore/lisbon-7k2q → calummoore/checkout-autocomplete, with No commits yet. Changes and Create PR compare with that base, so the later pull request holds only the new work. On a phone the row says No commits yet, and the top of the Checks tab names the same branches, as the create-pr variant shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    conversation: 'first-turn',
    banner: 'no-commits',
    base: 'stacked',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'create-pr',
      title: 'Create PR',
      description:
        'The agent changed files and has not committed them, so the bar offers Create PR into calummoore/checkout-autocomplete. On a phone the row opens the Checks tab. Its top names the branch and its base where Create PR stands: calummoore/lisbon-7k2q, then calummoore/checkout-autocomplete on a line of its own with its arrow. A phone has no tooltip, so both names show in full. So a member sees that the pull request stacks on another branch. Create PR stands under them.',
      props: { localWork: 'changes', files: 'checks', focus: 'files' },
    },
    {
      slug: 'base-moved',
      title: 'Base moved',
      description:
        'Pull request #482 merged, and GitHub deleted calummoore/checkout-autocomplete. The Worker moved the base of Saved carts to main, so the bar names calummoore/lisbon-7k2q → main. A line under the bar says: Now targets main, because the branch calummoore/checkout-autocomplete is no longer on GitHub. The line is a status, not a refusal, and it stays until a pull request opens, because a pull request names its own base on GitHub. On a phone the line shows at the top of the Checks tab, above the branch and its new base, calummoore/lisbon-7k2q → main.',
      props: { base: 'moved', files: 'checks', focus: 'files' },
    },
  ],
})
