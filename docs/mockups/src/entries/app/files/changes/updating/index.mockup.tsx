import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesChangesUpdating = defineScreen({
  title: 'Changes while a newer list can come',
  description:
    'The cloud computer resumed, and the header shows Ready, but the cloud computer has not sent its first full lists yet. Changes shows the five files that the workspace saved, with their summary. A small spinner follows the count of the Changes tab, and another follows All files, because one scan gives both lists. A quiet row above the summary says "Checking for newer changes". The rows stay readable, and a press still opens a diff. The new list replaces the rows, and then the row and the spinners go. A phone shows the same mark in the Files tab.',
  rationale:
    'File list update decision 1 C, which Cal chose on 7 December 2026: the workspace marks both lists as due when the runner connects, and the first complete list of each clears its mark. The header can show Ready 25 to 30 seconds before that first scan ends, so a mark that ends at Ready misses that time. The row has the quiet style of the notice of a limited list, not the amber of a list that is not the latest one, because nothing failed. It stands above the summary, because the newer list can change the totals too. The saved rows stay readable, as Cal chose on 13 November 2026.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
    listUpdates: 'due',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'While the sandbox starts',
      description:
        'Cal opened the stopped workspace, and its sandbox resumes. The header shows Starting, and the chat ends with the steps of the resume. Changes shows the saved list under the same mark: the spinners on the tabs, and the row above the summary.',
      rationale:
        'On 2 December 2026, Cal read the one changed file of a resume as the final list, because nothing on the list said that a newer one was coming. While the sandbox starts, the lists show the mark from the state of the sandbox, also before the runner connects. A stopped sandbox and a sandbox with an error show no mark, because no newer list comes until a start.',
      props: { sandbox: 'starting' },
    },
  ],
})
