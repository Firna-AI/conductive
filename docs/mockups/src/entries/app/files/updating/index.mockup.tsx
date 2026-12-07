import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesUpdating = defineScreen({
  title: 'All files while a newer list can come',
  description:
    'The cloud computer resumed, and the header shows Ready, but the cloud computer has not sent its first full lists yet. All files shows the tree that the workspace saved, with the marks of the changed files. A small spinner follows All files, and another follows the count of Changes, because one scan gives both lists. A quiet row above the tree says "Checking for newer files", and it stays in view while the tree scrolls. The new list replaces the tree, and then the row and the spinners go.',
  rationale:
    'File list update decision 1 C, which Cal chose on 7 December 2026, as app/files/changes/updating gives. A design call of 7 December 2026 gives All files the same mark as Changes, because one scan gives both lists, and an old tree can mislead in the same way. The row has the quiet style of the notice of a limited list, because nothing failed.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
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
        'Cal opened the stopped workspace, and its sandbox resumes. The header shows Starting, and the chat ends with the steps of the resume. All files shows the saved tree under the same mark: the spinners on the tabs, and the row above the tree.',
      rationale:
        'While the sandbox starts, the lists show the mark from the state of the sandbox, also before the runner connects, as the starting variant of app/files/changes/updating says.',
      props: { sandbox: 'starting' },
    },
  ],
})
