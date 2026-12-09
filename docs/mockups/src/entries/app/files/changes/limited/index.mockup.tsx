import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  largeBranchState,
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesChangesLimited = defineScreen({
  title: 'Changes of a large branch',
  description:
    'The branch of Checkout address autocomplete changes 2,243 files, because it recorded the address answers of its tests again. Changes lists 1,000 of them. When it leaves out files, it keeps the uncommitted changes first, then the committed changes, so the current edits stay listed. The summary and the Changes tab give the whole change: 2,243 files changed, with the lines that all of them add and remove. Under the summary, a row says "The totals include 1,243 files that are not listed. Review them in the terminal, or ask the agent." The row sits right under the summary, so it explains the totals and stays in view while the rows scroll. It names the count of the list, never the limit. The rows keep the order of Changes, by path. The edits of the agent show first here only because their paths come first. A press on a row still opens its diff.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    ...largeBranchState,
    files: 'changes',
    focus: 'files',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'repair-failed',
      title: 'After a failed repair',
      description:
        'An update of Changes was lost, and the fresh full list that the workspace asked for was lost too. Changes keeps the limited list that it saved, with its totals and its notice at the top. The next complete list replaces them. The amber notice under the lists says "The latest list of changes is unavailable", with the time since the failure. The totals and the count belong to the list that shows, so the two notices do not conflict.',
      props: { lostUpdate: 'changes-repair' },
    },
  ],
})
